package com.courtbooking.api.dto;

import com.courtbooking.api.model.PaymentStatus;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record ReservationRow(
        Long id,
        String court,
        String clientName,
        String clientPhone,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        BigDecimal totalPrice,
        PaymentStatus paymentStatus,
        String status
) {
}
