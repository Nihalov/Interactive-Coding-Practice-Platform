package com.nihal.codearena.workspace.dto;

import java.time.LocalDateTime;
import java.util.List;

public record WorkspaceResponse(
        Long version,
        LocalDateTime updatedAt,
        WorkspaceState state,
        List<WorkspaceElement> initialElements
) {
    public WorkspaceResponse(Long version, LocalDateTime updatedAt, WorkspaceState state) {
        this(version, updatedAt, state, List.of());
    }
}
