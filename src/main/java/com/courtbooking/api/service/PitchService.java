package com.courtbooking.api.service;

import com.courtbooking.api.dto.CreatePitchRequest;
import com.courtbooking.api.dto.PitchResponse;
import com.courtbooking.api.model.Pitch;
import com.courtbooking.api.repository.PitchRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PitchService {

    private final PitchRepository pitchRepository;

    public PitchService(PitchRepository pitchRepository) {
        this.pitchRepository = pitchRepository;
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
        pitch.setName(request.name().trim());

        String description = request.description();
        pitch.setDescription(description == null || description.isBlank() ? null : description.trim());

        pitch.setPricePerHour(request.pricePerHour());
        pitch.setActive(request.active() == null || request.active());

        pitchRepository.saveAndFlush(pitch);
        return toResponse(pitch);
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
