package com.courtbooking.api.dto;

import jakarta.validation.constraints.NotNull;

public record UpdatePitchActiveRequest(
        @NotNull(message = "Active status is required.")
        Boolean active
) {
}
