package com.courtbooking.api.service;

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
