package com.courtbooking.api.service;

import com.courtbooking.api.dto.CreatePitchRequest;
import com.courtbooking.api.dto.PitchResponse;
import com.courtbooking.api.model.Pitch;
import com.courtbooking.api.repository.PitchRepository;
import com.courtbooking.api.repository.ReservationRepository;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PitchService {

    private static final String PITCH_HAS_RESERVATIONS = "Cannot delete a pitch that has reservations.";

    private final PitchRepository pitchRepository;
    private final ReservationRepository reservationRepository;

    public PitchService(PitchRepository pitchRepository,
                        ReservationRepository reservationRepository) {
        this.pitchRepository = pitchRepository;
        this.reservationRepository = reservationRepository;
    }

    @Transactional(readOnly = true)
    public List<PitchResponse> list() {
        return pitchRepository.findAllByOrderByIdAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public PitchResponse create(CreatePitchRequest request) {
        Pitch pitch = new Pitch();
        applyRequest(pitch, request);
        pitchRepository.saveAndFlush(pitch);
        return toResponse(pitch);
    }

    @Transactional
    public PitchResponse update(Long id, CreatePitchRequest request) {
        Pitch pitch = findOrThrow(id);
        applyRequest(pitch, request);
        pitchRepository.saveAndFlush(pitch);
        return toResponse(pitch);
    }

    @Transactional
    public PitchResponse updateActive(Long id, boolean active) {
        Pitch pitch = findOrThrow(id);
        pitch.setActive(active);
        pitchRepository.saveAndFlush(pitch);
        return toResponse(pitch);
    }

    @Transactional
    public void delete(Long id) {
        Pitch pitch = findOrThrow(id);
        if (reservationRepository.existsByPitchId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, PITCH_HAS_RESERVATIONS);
        }
        try {
            pitchRepository.delete(pitch);
            pitchRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, PITCH_HAS_RESERVATIONS);
        }
    }

    private Pitch findOrThrow(Long id) {
        return pitchRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pitch not found."));
    }

    private void applyRequest(Pitch pitch, CreatePitchRequest request) {
        pitch.setName(request.name().trim());

        String description = request.description();
        pitch.setDescription(description == null || description.isBlank() ? null : description.trim());

        pitch.setPricePerHour(request.pricePerHour());
        pitch.setActive(request.active() == null || request.active());
    }

    private PitchResponse toResponse(Pitch pitch) {
        return new PitchResponse(
                pitch.getId(),
                pitch.getName(),
                pitch.getDescription(),
                pitch.getPricePerHour(),
                pitch.isActive(),
                pitch.getCreatedAt(),
                pitch.getUpdatedAt());
    }
}
