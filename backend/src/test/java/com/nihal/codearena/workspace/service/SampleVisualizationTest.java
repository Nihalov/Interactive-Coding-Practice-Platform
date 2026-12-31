package com.nihal.codearena.workspace.service;

import com.nihal.codearena.workspace.dto.WorkspaceElement;
import com.nihal.codearena.problem.entity.InputField;
import static com.nihal.codearena.problem.entity.InputField.Type.*;
import com.nihal.codearena.workspace.dto.WorkspaceState;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SampleVisualizationTest {
    private final SampleVisualization visualization = new SampleVisualization(new ObjectMapper());

    @Test
    void metadataOverridesAmbiguousInput() {
        var values = visualization.build("An array", "10 20 30", List.of(
                new InputField("a", INTEGER, 1), new InputField("b", INTEGER, 1), new InputField("c", INTEGER, 1)));
        assertEquals(List.of("a", "b", "c"), values.stream().map(WorkspaceElement::name).toList());
        assertEquals(List.of("10", "20", "30"), values.stream().map(WorkspaceElement::value).toList());
        var array = visualization.build("", "10 20 30", List.of(new InputField("nums", ARRAY, 1)));
        assertEquals(List.of(10L, 20L, 30L), array.getFirst().values());
        assertEquals("nums", array.getFirst().name());
        var string = visualization.build("number", "123", List.of(new InputField("digits", STRING, 1)));
        assertEquals(List.of("1", "2", "3"), string.getFirst().values());
    }

    @Test
    void usesEveryFieldAndFallsBackForIncompatibleExamples() {
        var fields = List.of(new InputField("nums", ARRAY, 1), new InputField("target", INTEGER, 2));
        var elements = visualization.build("", "7\n9", fields);
        assertEquals(List.of(7L), elements.getFirst().values());
        assertEquals("9", elements.getLast().value());
        for (String input : List.of("7", "7\n9\nother", "1 2\ntext", "1 2\n9 8", "")) {
            assertEquals(render("", input), visualization.build("", input, fields));
        }
        assertEquals(render("", "9"), visualization.build("", "9", null));
    }

    @Test
    void matrixSupportsHeaderAndVariableRowCount() {
        var fields = List.of(new InputField("rows", INTEGER, 1), new InputField("cols", INTEGER, 1),
                new InputField("grid", MATRIX, 2));
        var elements = visualization.build("", "2 3\n1 2 3\n4 5 6", fields);
        assertEquals(List.of("rows", "cols", "grid0", "grid1"), elements.stream().map(WorkspaceElement::name).toList());
        assertEquals(List.of(4L, 5L, 6L), elements.getLast().values());
        new WorkspaceValidator().validate(new WorkspaceState(1, elements));
    }

    private List<WorkspaceElement> render(String description, String input) {
        var elements = visualization.build(description, input);
        new WorkspaceValidator().validate(new WorkspaceState(1, elements));
        return elements;
    }

    @Test
    void keepsLengthArrayAndTarget() {
        var elements = render("Read an array and a target", "4\r\n2 7 11 15\r\n9\r\n");
        assertEquals(List.of("n", "arr", "target"), elements.stream().map(WorkspaceElement::name).toList());
        assertEquals("4", elements.getFirst().value());
        assertEquals(List.of(2L, 7L, 11L, 15L), elements.get(1).values());
        assertEquals("9", elements.getLast().value());
    }

    @Test
    void distinguishesNumbersCharactersAndArrays() {
        assertEquals("42", render("Enter a number", "42").getFirst().value());
        assertEquals(List.of(42L), render("Enter an array", "42").getFirst().values());
        assertEquals(List.of("a", "b", "a"), render("Palindrome", "aba").getFirst().values());
        assertEquals(List.of("[", "]"), render("Check brackets", "[]").getFirst().values());
        assertEquals(List.of("1", "2"), render("numeric string", "12").getFirst().values());
        assertEquals(2, render("Add two integers", "2 3").size());
        assertEquals(List.of(-3L, 0L, 5L), render("Maximum", "-3 0 5").getFirst().values());
    }

    @Test
    void retainsMatrixDimensionsAndAllRows() {
        var grid = render("First line: rows and columns", "2 3\n1 0 1\n0 1 1");
        assertEquals(List.of("rows", "cols", "row0", "row1"), grid.stream().map(WorkspaceElement::name).toList());
        assertEquals("2", grid.get(0).value());
        assertEquals("3", grid.get(1).value());
        assertEquals(List.of(0L, 1L, 1L), grid.getLast().values());
        assertEquals(2, render("matrix", "[[1,2],[3,4]]").size());
    }

    @Test
    void namesAndLimitsArePreserved() {
        var rows = render("", "nums = [2,7,11,15], target = 9");
        assertEquals("nums", rows.getFirst().name());
        assertEquals("target", rows.getLast().name());
        assertEquals(2, render("", "x".repeat(101)).size());
        assertTrue(render("", "").isEmpty());
        assertEquals("[null]", render("", "[null]").getFirst().text());
        assertEquals("9007199254740993", render("", "9007199254740993 1").getFirst().values().getFirst());
    }
}
