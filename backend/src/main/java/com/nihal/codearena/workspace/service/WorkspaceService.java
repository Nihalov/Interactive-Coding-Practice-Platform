package com.nihal.codearena.workspace.service;

import com.nihal.codearena.auth.repository.UserRepository;
import com.nihal.codearena.common.exception.ConflictException;
import com.nihal.codearena.common.exception.RequestValidationException;
import com.nihal.codearena.common.exception.ResourceNotFoundException;
import com.nihal.codearena.problem.entity.Problem;
import com.nihal.codearena.problem.repository.ProblemRepository;
import com.nihal.codearena.testcase.repository.TestCaseRepository;
import com.nihal.codearena.workspace.dto.SaveWorkspaceRequest;
import com.nihal.codearena.workspace.dto.WorkspaceResponse;
import com.nihal.codearena.workspace.dto.WorkspaceState;
import com.nihal.codearena.workspace.entity.Workspace;
import com.nihal.codearena.workspace.repository.WorkspaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class WorkspaceService {

    private static final int MAX_JSON_CHARS = 2_000_000;
    private static final String STALE_MESSAGE =
            "The workspace was changed elsewhere. Reload it and apply your changes again.";

    private final WorkspaceRepository workspaceRepository;
    private final ProblemRepository problemRepository;
    private final UserRepository userRepository;
    private final WorkspaceValidator validator;
    private final ObjectMapper objectMapper;
    private final TestCaseRepository testCases;
    private final SampleVisualization visualization;

    @Transactional(readOnly = true)
    public List<Long> sampleIds(String slug) {
        return testCases.publicSampleIds(findProblem(slug).getId());
    }

    private record Selection(Long first, Long selected) {}

    private Selection selection(Problem problem, Long sampleId) {
        var ids = testCases.publicSampleIds(problem.getId());
        if (sampleId != null && !ids.contains(sampleId))
            throw new ResourceNotFoundException("Sample not found");
        Long first = ids.isEmpty() ? null : ids.getFirst();
        return new Selection(first, sampleId == null ? first : sampleId);
    }

    @Transactional(readOnly = true)
    public WorkspaceResponse get(Long userId, String slug, Long sampleId) {
        Problem problem = findProblem(slug);
        Selection selection = selection(problem, sampleId);
        var row = workspaceRepository.findByUserIdAndProblemId(userId, problem.getId());
        var saved = row.map(w -> readBook(w, selection.first()).canvas(selection.selected()));
        var sample = java.util.Optional.ofNullable(selection.selected())
                .flatMap(id -> testCases.findByIdAndProblemIdAndSampleTrue(id, problem.getId()));
        // Keep the public input separate from the user's saved edits for undoable resets.
        return new WorkspaceResponse(saved.map(Canvas::version).orElse(null),
                saved.isPresent() ? row.get().getUpdatedAt() : null,
                saved.map(Canvas::state).orElseGet(() -> new WorkspaceState(WorkspaceValidator.SCHEMA_VERSION, List.of())),
                sample.map(t -> visualization.build(problem.getDescription(), t.getInput(), problem.getInputs()))
                        .orElseGet(List::of));
    }

    @Transactional
    public WorkspaceResponse save(Long userId, String slug, Long sampleId, SaveWorkspaceRequest request) {
        Problem problem = findProblem(slug);
        Selection selection = selection(problem, sampleId);
        validator.validate(request.state());
        if (serialize(request.state()).length() > MAX_JSON_CHARS) {
            throw new RequestValidationException("Workspace is too large",
                    Map.of("state", "must be smaller than " + (MAX_JSON_CHARS / 1000) + " KB"));
        }
        Workspace row = workspaceRepository.findByUserIdAndProblemId(userId, problem.getId())
                .orElseGet(() -> Workspace.builder().user(userRepository.getReferenceById(userId))
                        .problem(problem).build());
        Book book = readBook(row, selection.first());
        Canvas saved = book.put(selection.selected(), request);
        row.setStateJson(objectMapper.writeValueAsString(book));
        try {
            Workspace updated = workspaceRepository.saveAndFlush(row);
            return new WorkspaceResponse(saved.version(), updated.getUpdatedAt(), saved.state());
        } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
            throw new ConflictException(STALE_MESSAGE);
        }
    }

    // Hibernate protects the whole JSON write. Each browser draft tracks only its own canvas version.
    record Canvas(long version, WorkspaceState state) {}
    record Book(Map<String, Canvas> canvases) {
        Canvas canvas(Long id) { return canvases.get(id == null ? "blank" : id.toString()); }

        Canvas put(Long id, SaveWorkspaceRequest request) {
            Canvas prior = canvas(id);
            if (!Objects.equals(prior == null ? null : prior.version(), request.version()))
                throw new ConflictException(STALE_MESSAGE);
            Canvas next = new Canvas(prior == null ? 0 : prior.version() + 1, request.state());
            canvases.put(id == null ? "blank" : id.toString(), next);
            return next;
        }
    }

    Book readBook(Workspace row, Long first) {
        var book = new Book(new LinkedHashMap<>());
        if (row.getStateJson() == null) return book;
        var root = objectMapper.readTree(row.getStateJson());
        if (root.has("canvases")) return objectMapper.treeToValue(root, Book.class);
        // Existing single-canvas documents belong to the first example.
        var state = objectMapper.treeToValue(root, WorkspaceState.class);
        book.canvases().put(first == null ? "blank" : first.toString(), new Canvas(row.getVersion(), state));
        return book;
    }

    private Problem findProblem(String slug) {
        return problemRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Problem not found"));
    }

    private String serialize(WorkspaceState state) {
        try {
            return objectMapper.writeValueAsString(state);
        } catch (RuntimeException e) {
            throw new IllegalStateException("Could not serialize workspace", e);
        }
    }

}
