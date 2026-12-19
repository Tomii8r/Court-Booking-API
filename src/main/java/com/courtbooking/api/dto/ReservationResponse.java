package com.courtbooking.api.dto;

import com.courtbooking.api.model.PaymentStatus;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record ReservationResponse(
        Long id,
        Long pitchId,
        String court,
        String clientName,
        String clientPhone,
        OffsetDateTime startTime,
        OffsetDateTime endTime,
        BigDecimal totalPrice,
        BigDecimal paidAmount,
        PaymentStatus paymentStatus,
        boolean completed
) {
}
