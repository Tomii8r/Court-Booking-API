package com.courtbooking.api.service;

import com.courtbooking.api.dto.CreateReservationRequest;
import com.courtbooking.api.dto.ReservationResponse;
import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.api.model.Pitch;
import com.courtbooking.api.model.Reservation;
import com.courtbooking.api.repository.PitchRepository;
import com.courtbooking.api.repository.ReservationRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.OffsetDateTime;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReservationService {

    private static final BigDecimal SECONDS_PER_HOUR = BigDecimal.valueOf(3600);
    private static final String OVERLAP_MESSAGE = "The pitch is already booked during that time range.";

    private final ReservationRepository reservationRepository;
    private final PitchRepository pitchRepository;

    public ReservationService(ReservationRepository reservationRepository,
                              PitchRepository pitchRepository) {
        this.reservationRepository = reservationRepository;
        this.pitchRepository = pitchRepository;
    }

    @Transactional
    public ReservationResponse create(CreateReservationRequest request) {
        if (!request.endTime().isAfter(request.startTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time.");
        }

        Pitch pitch = pitchRepository.findById(request.pitchId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pitch not found."));
        if (!pitch.isActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pitch is not active.");
        }

        if (reservationRepository.countActiveOverlap(
                pitch.getId(), request.startTime(), request.endTime()) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, OVERLAP_MESSAGE);
        }

        BigDecimal totalPrice = calculateTotalPrice(
                pitch.getPricePerHour(), request.startTime(), request.endTime());
        PaymentStatus paymentStatus = request.paymentStatus() == null
                ? PaymentStatus.PENDING
                : request.paymentStatus();
        BigDecimal paidAmount = resolvePaidAmount(paymentStatus, request.paidAmount(), totalPrice);

        Reservation reservation = new Reservation();
        reservation.setPitch(pitch);
        reservation.setClientName(request.clientName().trim());
        reservation.setClientPhone(request.clientPhone().trim());
        reservation.setStartTime(request.startTime());
        reservation.setEndTime(request.endTime());
        reservation.setTotalPrice(totalPrice);
        reservation.setPaymentStatus(paymentStatus);
        reservation.setPaidAmount(paidAmount);
        reservation.setCompleted(false);

        try {
            reservationRepository.saveAndFlush(reservation);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, OVERLAP_MESSAGE);
        }

        return toResponse(reservation);
    }

    private BigDecimal calculateTotalPrice(BigDecimal pricePerHour, OffsetDateTime start, OffsetDateTime end) {
        long seconds = Duration.between(start, end).toSeconds();
        if (seconds <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time.");
        }
        BigDecimal hours = BigDecimal.valueOf(seconds)
                .divide(SECONDS_PER_HOUR, 10, RoundingMode.HALF_UP);
        return pricePerHour.multiply(hours).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal resolvePaidAmount(PaymentStatus paymentStatus,
                                         BigDecimal requestedPaidAmount,
                                         BigDecimal totalPrice) {
        return switch (paymentStatus) {
            case PENDING -> {
                if (requestedPaidAmount != null && requestedPaidAmount.signum() > 0) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Paid amount must be 0 when payment status is PENDING.");
                }
                yield BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            }
            case PAID -> totalPrice;
            case DEPOSIT_PAID -> {
                if (requestedPaidAmount == null || requestedPaidAmount.signum() <= 0) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Deposit amount must be greater than 0.");
                }
                BigDecimal deposit = requestedPaidAmount.setScale(2, RoundingMode.HALF_UP);
                if (deposit.compareTo(totalPrice) > 0) {
                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Paid amount cannot exceed total price.");
                }
                yield deposit;
            }
        };
    }

    private ReservationResponse toResponse(Reservation reservation) {
        return new ReservationResponse(
                reservation.getId(),
                reservation.getPitch().getId(),
                reservation.getPitch().getName(),
                reservation.getClientName(),
                reservation.getClientPhone(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getTotalPrice(),
                reservation.getPaidAmount(),
                reservation.getPaymentStatus(),
                reservation.isCompleted());
    }
}
