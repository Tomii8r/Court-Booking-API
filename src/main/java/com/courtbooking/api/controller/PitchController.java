package com.courtbooking.api.controller;

import com.courtbooking.api.dto.CreatePitchRequest;
import com.courtbooking.api.dto.PitchResponse;
import com.courtbooking.api.dto.UpdatePitchActiveRequest;
import com.courtbooking.api.service.PitchService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pitches")
public class PitchController {

    private final PitchService pitchService;

    public PitchController(PitchService pitchService) {
        this.pitchService = pitchService;
    }

    @GetMapping
    public List<PitchResponse> list() {
        return pitchService.list();
    }

    @PostMapping
    public ResponseEntity<PitchResponse> create(@Valid @RequestBody CreatePitchRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(pitchService.create(request));
    }

    @PutMapping("/{id}")
    public PitchResponse update(@PathVariable Long id,
                                @Valid @RequestBody CreatePitchRequest request) {
        return pitchService.update(id, request);
    }

    @PatchMapping("/{id}/active")
    public PitchResponse updateActive(@PathVariable Long id,
                                      @Valid @RequestBody UpdatePitchActiveRequest request) {
        return pitchService.updateActive(id, request.active());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        pitchService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
