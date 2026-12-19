package com.courtbooking.api.dto;

import java.util.List;

public record DashboardResponse(
        DashboardSummary summary,
        List<ReservationRow> reservations,
        List<PitchAvailability> pitches
) {
}
