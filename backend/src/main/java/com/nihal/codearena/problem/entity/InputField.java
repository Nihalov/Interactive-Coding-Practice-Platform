package com.nihal.codearena.problem.entity;

import com.nihal.codearena.common.exception.RequestValidationException;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** One-based stdin lines. Scalars sharing a line consume tokens in declaration order. */
public record InputField(String name, Type type, int line) {
    public enum Type { INTEGER, NUMBER, BOOLEAN, STRING, ARRAY, MATRIX }

    public static List<InputField> checked(List<InputField> fields) {
        if (fields == null || fields.isEmpty()) return null;
        if (fields.size() > 100) throw invalid("Use at most 100 inputs.");
        Set<String> names = new HashSet<>();
        InputField previous = null;
        for (InputField field : fields) {
            if (field == null || field.type == null || field.name == null ||
                    !field.name.matches("[A-Za-z_][A-Za-z0-9_]{0,29}"))
                throw invalid("Each field needs a type and a valid identifier of up to 30 characters.");
            if (!names.add(field.name)) throw invalid("Input names must be unique.");
            if (previous == null ? field.line != 1 :
                    field.line < previous.line || field.line > previous.line + 1)
                throw invalid("Start at line 1 and describe every line in order.");
            if (previous != null && previous.type == Type.MATRIX)
                throw invalid("A matrix consumes all remaining lines and must come last.");
            if (previous != null && previous.line == field.line &&
                    (previous.needsWholeLine() || field.needsWholeLine()))
                throw invalid("An array, matrix or string needs its own line.");
            previous = field;
        }
        return List.copyOf(fields);
    }

    private boolean needsWholeLine() {
        return type == Type.ARRAY || type == Type.MATRIX || type == Type.STRING;
    }

    private static RequestValidationException invalid(String message) {
        return new RequestValidationException("Invalid input definition", Map.of("inputs", message));
    }
}
