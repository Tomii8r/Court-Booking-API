package com.courtbooking.api.repository;

import com.courtbooking.api.model.Pitch;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PitchRepository extends JpaRepository<Pitch, Long> {

    List<Pitch> findAllByOrderByIdAsc();
}
