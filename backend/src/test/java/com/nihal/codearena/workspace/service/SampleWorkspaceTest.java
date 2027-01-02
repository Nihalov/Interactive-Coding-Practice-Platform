package com.nihal.codearena.workspace.service;

import com.nihal.codearena.common.exception.ConflictException;
import com.nihal.codearena.common.exception.ResourceNotFoundException;
import com.nihal.codearena.problem.entity.Problem;
import com.nihal.codearena.problem.repository.ProblemRepository;
import com.nihal.codearena.testcase.repository.TestCaseRepository;
import com.nihal.codearena.testcase.entity.TestCase;
import com.nihal.codearena.workspace.dto.SaveWorkspaceRequest;
import com.nihal.codearena.workspace.dto.WorkspaceState;
import com.nihal.codearena.workspace.entity.Workspace;
import com.nihal.codearena.workspace.repository.WorkspaceRepository;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SampleWorkspaceTest {
    @Test
    void savedEditsAndResetValuesAreReturnedSeparatelyForTheSelectedSample() {
        var mapper = new ObjectMapper();
        var problems = mock(ProblemRepository.class);
        var cases = mock(TestCaseRepository.class);
        var workspaces = mock(WorkspaceRepository.class);
        var visualization = new SampleVisualization(mapper);
        var service = new WorkspaceService(workspaces, problems, null, new WorkspaceValidator(), mapper, cases, visualization);
        var problem = Problem.builder().id(2L).description("An array").build();
        when(problems.findBySlug("sum")).thenReturn(Optional.of(problem));
        when(cases.publicSampleIds(2L)).thenReturn(List.of(10L, 20L));
        when(cases.findByIdAndProblemIdAndSampleTrue(20L, 2L))
                .thenReturn(Optional.of(TestCase.builder().input("3 4").sample(true).build()));
        var row = Workspace.builder().version(1L).build();
        when(workspaces.findByUserIdAndProblemId(1L, 2L)).thenReturn(Optional.of(row));
        when(workspaces.saveAndFlush(row)).thenReturn(row);
        service.save(1L, "sum", 20L, new SaveWorkspaceRequest(null,
                new WorkspaceState(1, visualization.build("", "9 8"))));
        var loaded = service.get(1L, "sum", 20L);
        assertEquals("[9, 8]", loaded.state().elements().getFirst().values().toString());
        assertEquals("[3, 4]", loaded.initialElements().getFirst().values().toString());
        verify(cases, never()).findByIdAndProblemIdAndSampleTrue(10L, 2L);
    }

    @Test
    void legacyCanvasSurvivesSwitchingReorderingAndConflicts() {
        var mapper = new ObjectMapper();
        var problems = mock(ProblemRepository.class);
        var cases = mock(TestCaseRepository.class);
        var workspaces = mock(WorkspaceRepository.class);
        var visualization = new SampleVisualization(mapper);
        var service = new WorkspaceService(workspaces, problems, null, new WorkspaceValidator(), mapper, cases, visualization);
        var first = new WorkspaceState(1, visualization.build("", "1 2"));
        var second = new WorkspaceState(1, visualization.build("", "3 4"));
        var row = Workspace.builder().version(7L).stateJson(mapper.writeValueAsString(first)).build();
        when(problems.findBySlug("sum")).thenReturn(Optional.of(Problem.builder().id(2L).build()));
        when(cases.publicSampleIds(2L)).thenReturn(List.of(10L, 20L));
        when(workspaces.findByUserIdAndProblemId(1L, 2L)).thenReturn(Optional.of(row));
        when(workspaces.saveAndFlush(row)).thenReturn(row);
        assertEquals(7L, service.get(1L, "sum", 10L).version());
        assertNull(service.get(1L, "sum", 20L).version());
        service.save(1L, "sum", 20L, new SaveWorkspaceRequest(null, second));
        when(cases.publicSampleIds(2L)).thenReturn(List.of(20L, 10L));
        assertEquals("1", service.get(1L, "sum", 10L).state().elements().getFirst().values().getFirst().toString());
        assertEquals("3", service.get(1L, "sum", null).state().elements().getFirst().values().getFirst().toString());
        assertThrows(ConflictException.class, () -> service.save(1L, "sum", 20L, new SaveWorkspaceRequest(null, first)));
        when(cases.publicSampleIds(2L)).thenReturn(List.of(10L));
        assertThrows(ResourceNotFoundException.class, () -> service.get(1L, "sum", 20L));
        assertThrows(ResourceNotFoundException.class, () -> service.save(1L, "sum", 20L, new SaveWorkspaceRequest(0L, first)));
    }
}
