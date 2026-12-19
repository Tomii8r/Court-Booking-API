package com.courtbooking.api.repository;

import com.courtbooking.api.model.Reservation;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    @Query("""
            select r from Reservation r
            join fetch r.pitch
            where r.startTime < :dayEnd and r.endTime > :dayStart
            order by r.startTime asc
            """)
    List<Reservation> findOverlapping(@Param("dayStart") OffsetDateTime dayStart,
                                      @Param("dayEnd") OffsetDateTime dayEnd);
}
