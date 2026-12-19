package com.courtbooking.api.dto;

import com.courtbooking.api.model.PaymentStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record CreateReservationRequest(
        @NotNull(message = "Pitch is required.")
        Long pitchId,

        @NotBlank(message = "Client name is required.")
        @Size(max = 150, message = "Client name must be at most 150 characters.")
        String clientName,

        @NotBlank(message = "Client phone is required.")
        @Size(max = 50, message = "Client phone must be at most 50 characters.")
        String clientPhone,

        @NotNull(message = "Start time is required.")
        OffsetDateTime startTime,

        @NotNull(message = "End time is required.")
        OffsetDateTime endTime,

        PaymentStatus paymentStatus,

        @DecimalMin(value = "0.00", message = "Paid amount must be positive.")
        @Digits(integer = 12, fraction = 2, message = "Paid amount is invalid.")
        BigDecimal paidAmount
) {
}
