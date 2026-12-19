package com.courtbooking.api.service;

import com.courtbooking.api.dto.DashboardResponse;
import com.courtbooking.api.dto.DashboardSummary;
import com.courtbooking.api.dto.PitchAvailability;
import com.courtbooking.api.dto.ReservationRow;
import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.api.model.Pitch;
import com.courtbooking.api.model.Reservation;
import com.courtbooking.api.repository.PitchRepository;
import com.courtbooking.api.repository.ReservationRepository;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private static final Duration ENDING_SOON_WINDOW = Duration.ofMinutes(15);

    private static final String RESERVATION_LIVE = "LIVE";
    private static final String RESERVATION_ENDING_SOON = "ENDING_SOON";
    private static final String RESERVATION_UPCOMING = "UPCOMING";
    private static final String RESERVATION_OVERDUE = "OVERDUE";

    private static final String PITCH_IN_PLAY = "IN_PLAY";
    private static final String PITCH_ENDING_SOON = "ENDING_SOON";
    private static final String PITCH_AVAILABLE = "AVAILABLE";
    private static final String PITCH_MAINTENANCE = "MAINTENANCE";

    private final ReservationRepository reservationRepository;
    private final PitchRepository pitchRepository;

    public DashboardService(ReservationRepository reservationRepository,
                            PitchRepository pitchRepository) {
        this.reservationRepository = reservationRepository;
        this.pitchRepository = pitchRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboard(ZoneId zone) {
        ZonedDateTime nowZoned = ZonedDateTime.now(zone);
        OffsetDateTime now = nowZoned.toOffsetDateTime();
        OffsetDateTime dayStart = nowZoned.toLocalDate().atStartOfDay(zone).toOffsetDateTime();
        OffsetDateTime dayEnd = dayStart.plusDays(1);

        List<Reservation> todayReservations = reservationRepository.findOverlapping(dayStart, dayEnd);
        List<Pitch> pitches = pitchRepository.findAllByOrderByIdAsc();

        int bookingsToday = todayReservations.size();
        int playingNow = 0;
        BigDecimal revenueToday = BigDecimal.ZERO;
        List<ReservationRow> rows = new ArrayList<>();
        Map<Long, String> currentPitchStatus = new HashMap<>();

        for (Reservation reservation : todayReservations) {
            String status = resolveReservationStatus(reservation, now);

            boolean inProgress = RESERVATION_LIVE.equals(status) || RESERVATION_ENDING_SOON.equals(status);
            if (inProgress) {
                playingNow++;
                currentPitchStatus.putIfAbsent(
                        reservation.getPitch().getId(),
                        RESERVATION_ENDING_SOON.equals(status) ? PITCH_ENDING_SOON : PITCH_IN_PLAY);
            }

            if (reservation.getPaymentStatus() == PaymentStatus.PAID
                    || reservation.getPaymentStatus() == PaymentStatus.DEPOSIT_PAID) {
                revenueToday = revenueToday.add(reservation.getPaidAmount());
            }

            if (!reservation.isCompleted()) {
                rows.add(toReservationRow(reservation, status));
            }
        }

        int activePitches = 0;
        int occupiedPitches = 0;
        List<PitchAvailability> pitchAvailabilities = new ArrayList<>();
        for (Pitch pitch : pitches) {
            String status;
            if (!pitch.isActive()) {
                status = PITCH_MAINTENANCE;
            } else {
                activePitches++;
                String current = currentPitchStatus.get(pitch.getId());
                if (current != null) {
                    occupiedPitches++;
                    status = current;
                } else {
                    status = PITCH_AVAILABLE;
                }
            }
            pitchAvailabilities.add(new PitchAvailability(
                    pitch.getId(), pitch.getName(), pitch.getDescription(), pitch.getPricePerHour(), status));
        }

        int occupancyPct = activePitches == 0
                ? 0
                : (int) Math.round(occupiedPitches * 100.0 / activePitches);

        DashboardSummary summary = new DashboardSummary(
                bookingsToday, playingNow, revenueToday, occupancyPct, playingNow);

        return new DashboardResponse(summary, rows, pitchAvailabilities);
    }

    private String resolveReservationStatus(Reservation reservation, OffsetDateTime now) {
        if (reservation.isCompleted()) {
            return "COMPLETED";
        }
        if (!reservation.getEndTime().isAfter(now)) {
            return RESERVATION_OVERDUE;
        }
        if (!reservation.getStartTime().isAfter(now)) {
            Duration remaining = Duration.between(now, reservation.getEndTime());
            return remaining.compareTo(ENDING_SOON_WINDOW) <= 0
                    ? RESERVATION_ENDING_SOON
                    : RESERVATION_LIVE;
        }
        return RESERVATION_UPCOMING;
    }

    private ReservationRow toReservationRow(Reservation reservation, String status) {
        return new ReservationRow(
                reservation.getId(),
                reservation.getPitch().getName(),
                reservation.getClientName(),
                reservation.getClientPhone(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getTotalPrice(),
                reservation.getPaymentStatus(),
                status);
    }
}
