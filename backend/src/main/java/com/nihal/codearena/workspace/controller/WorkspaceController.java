package com.nihal.codearena.workspace.controller;

import com.nihal.codearena.workspace.dto.SaveWorkspaceRequest;
import com.nihal.codearena.workspace.dto.WorkspaceResponse;
import com.nihal.codearena.workspace.service.WorkspaceService;
import com.nihal.codearena.workspace.service.SampleVisualization;
import com.nihal.codearena.workspace.dto.WorkspaceElement;
import com.nihal.codearena.problem.entity.InputField;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/problems")
@RequiredArgsConstructor
public class WorkspaceController {

    private final WorkspaceService workspaceService;
    private final SampleVisualization visualization;

    public record Preview(@NotNull @Size(max = 100000) String input,
                          @NotNull String description, List<InputField> inputs) {}

    @PostMapping("/workspace/preview")
    @PreAuthorize("hasRole('ADMIN')")
    public List<WorkspaceElement> preview(@Valid @RequestBody Preview request) {
        return visualization.build(request.description(), request.input(), InputField.checked(request.inputs()));
    }

    @GetMapping("/{slug}/workspace/samples")
    public List<Long> samples(@PathVariable String slug) {
        return workspaceService.sampleIds(slug);
    }

    @GetMapping("/{slug}/workspace")
    public WorkspaceResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable String slug,
                                 @RequestParam(required = false) Long sampleId) {
        return workspaceService.get(userId(jwt), slug, sampleId);
    }

    @PutMapping("/{slug}/workspace")
    public WorkspaceResponse save(@AuthenticationPrincipal Jwt jwt,
                                  @PathVariable String slug,
                                  @RequestParam(required = false) Long sampleId,
                                  @Valid @RequestBody SaveWorkspaceRequest request) {
        return workspaceService.save(userId(jwt), slug, sampleId, request);
    }

    private static Long userId(Jwt jwt) {
        return Long.parseLong(jwt.getSubject());
    }
}
