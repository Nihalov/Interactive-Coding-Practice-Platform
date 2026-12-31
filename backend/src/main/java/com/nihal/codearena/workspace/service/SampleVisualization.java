package com.nihal.codearena.workspace.service;

import com.nihal.codearena.problem.entity.InputField;
import com.nihal.codearena.workspace.dto.WorkspaceElement;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/** Converts public stdin to ordinary, editable workspace elements. No solution hints. */
@Component
@RequiredArgsConstructor
public class SampleVisualization {
    private final ObjectMapper mapper;
    private static final Pattern ASSIGNMENT = Pattern.compile("^([A-Za-z_]\\w{0,29})\\s*=\\s*(.*)$");
    private static final Pattern NUMBER = Pattern.compile("-?(?:0|[1-9]\\d*)(?:\\.\\d+)?");
    private static final Pattern TWO_SCALARS = Pattern.compile("\\b(two integers|two numbers|a and b)\\b");

    public List<WorkspaceElement> build(String description, String input, List<InputField> fields) {
        if (fields == null || fields.isEmpty() || input == null || input.length() > 32000)
            return build(description, input);
        String[] lines = input.lines().toArray(String[]::new);
        if (lines.length > 500) return notes(input);
        Scene scene = new Scene();
        int next = 0;
        for (int i = 0; i < lines.length; i++) {
            int first = next;
            while (next < fields.size() && fields.get(next).line() == i + 1) next++;
            // Never return half a layout when an example doesn't match the definition.
            if (first == next) return build(description, input);
            InputField field = fields.get(first);
            String raw = lines[i];
            var assignment = ASSIGNMENT.matcher(raw.trim());
            if (assignment.matches() && field.name().equals(assignment.group(1))) raw = assignment.group(2);
            switch (field.type()) {
                case STRING -> {
                    if (raw.length() >= 2 && raw.startsWith("\"") && raw.endsWith("\""))
                        raw = raw.substring(1, raw.length() - 1);
                    scene.characters(field.name(), raw);
                }
                case ARRAY -> {
                    if (!arrayLine(scene, field.name(), raw)) return build(description, input);
                }
                case MATRIX -> {
                    if (i == lines.length - 1 && raw.trim().startsWith("[[")) {
                        if (!bracketed(scene, field.name(), raw.trim())) return build(description, input);
                    } else {
                        for (int row = i; row < lines.length; row++) {
                            if (!arrayLine(scene, field.name() + (row - i), row == i ? raw : lines[row]))
                                return build(description, input);
                        }
                    }
                    i = lines.length - 1;
                }
                default -> {
                    String[] parts = raw.trim().split("[,\\s]+");
                    if (parts.length != next - first) return build(description, input);
                    for (int k = first; k < next; k++) {
                        InputField scalar = fields.get(k);
                        String value = parts[k - first];
                        boolean valid = switch (scalar.type()) {
                            case INTEGER -> value.matches("[+-]?\\d+");
                            case NUMBER -> NUMBER.matcher(value).matches();
                            case BOOLEAN -> value.equals("true") || value.equals("false");
                            default -> false;
                        };
                        if (!valid) return build(description, input);
                        scene.variable(scalar.name(), value);
                    }
                }
            }
        }
        if (next != fields.size() || scene.invalid || scene.elements.size() > 500)
            return build(description, input);
        return scene.elements;
    }

    private boolean arrayLine(Scene scene, String name, String raw) {
        String value = raw.trim();
        if (value.startsWith("[")) return bracketed(scene, name, value);
        scene.array(name, value.isEmpty() ? List.of() :
                Arrays.stream(value.split("[,\\s]+")).map(this::cell).toList());
        return true;
    }

    public List<WorkspaceElement> build(String description, String input) {
        if (input == null || input.isEmpty()) return List.of();
        String hints = description.toLowerCase(Locale.ROOT).split("\\bexample\\b", 2)[0];
        String[] lines = input.lines().toArray(String[]::new);
        Scene scene = new Scene();
        if (lines.length > 500 || input.length() > 32000) return notes(input);
        String[] header = lines[0].trim().split("\\s+");
        boolean matrix = header.length == 2 && header[0].equals(String.valueOf(lines.length - 1))
                && header[1].matches("[1-9]\\d{0,2}") && lines.length > 1
                && (hints.contains("matrix") || hints.contains("grid") || hints.contains("rows and columns"));
        if (matrix) {
            scene.variable("rows", header[0]);
            scene.variable("cols", header[1]);
        }
        for (int i = matrix ? 1 : 0; i < lines.length; i++) {
            String line = lines[i];
            // Only separate comma-delimited assignments outside quoted strings.
            String[] fields = line.contains("\"") ? new String[]{line}
                    : line.split(",\\s*(?=[A-Za-z_]\\w{0,29}\\s*=)");
            for (String field : fields) {
                var match = ASSIGNMENT.matcher(field.trim());
                String name = match.matches() ? match.group(1) : null;
                String raw = name == null ? field : match.group(2);
                String value = raw.trim();
                String[] tokens = value.split("(?:\\s*,\\s*|\\s+)", -1);
                boolean numeric = Arrays.stream(tokens).allMatch(t -> NUMBER.matcher(t).matches());
                if (matrix) {
                    name = "row" + (i - 1);
                    if (tokens.length == 1 && value.length() > 1 && header[1].equals(String.valueOf(value.length()))) {
                        scene.characters(name, value);
                    } else {
                        scene.array(name, Arrays.stream(tokens).map(this::cell).toList());
                    }
                } else if (value.startsWith("[") && value.endsWith("]") && !hints.contains("bracket")) {
                    if (!bracketed(scene, name, value)) scene.characters(name, raw);
                } else if (value.startsWith("\"") && value.endsWith("\"") && value.length() >= 2) {
                    scene.characters(name, value.substring(1, value.length() - 1));
                } else if (numeric && name == null && lines.length == 1 &&
                        (hints.contains("string of digits") || hints.contains("numeric string"))) {
                    scene.characters(null, raw);
                } else if (numeric && tokens.length == 2 && name == null && TWO_SCALARS.matcher(hints).find()) {
                    scene.variable("a", tokens[0]);
                    scene.variable("b", tokens[1]);
                } else if ((numeric && tokens.length > 1) ||
                        (name == null && lines.length == 1 && numeric && hints.contains("array"))) {
                    scene.array(name, Arrays.stream(tokens).map(this::cell).toList());
                } else if (numeric || value.equals("true") || value.equals("false")) {
                    if (name == null && i == lines.length - 1 && i > 0 && hints.contains("target")) name = "target";
                    if (name == null && i == 0 && lines.length > 1 &&
                            value.equals(String.valueOf(lines[1].trim().split("\\s+").length))) name = "n";
                    scene.variable(name, value);
                } else {
                    scene.characters(name, raw);
                }
                if (scene.elements.size() > 500) return notes(input);
            }
        }
        return scene.invalid ? notes(input) : scene.elements;
    }

    private boolean bracketed(Scene scene, String name, String value) {
        try {
            Object[] data = mapper.readValue(value, Object[].class);
            if (data.length > 0 && Arrays.stream(data).allMatch(List.class::isInstance)) {
                if (data.length > 500) return false;
                for (int i = 0; i < data.length; i++) {
                    scene.array((name == null ? "row" : name) + i, (List<?>) data[i]);
                }
            } else {
                scene.array(name, Arrays.asList(data));
            }
            return true;
        } catch (JacksonException ignored) {
            return false;
        }
    }

    private Object cell(String token) {
        if (!NUMBER.matcher(token).matches()) return token;
        try {
            if (token.contains(".")) {
                double d = Double.parseDouble(token);
                return Double.isFinite(d) ? d : token;
            }
            long n = Long.parseLong(token);
            if (n >= -9007199254740991L && n <= 9007199254740991L) return n;
        } catch (NumberFormatException ignored) {
            // Preserve integers outside the browser's exact range as text.
        }
        return token;
    }

    private static List<WorkspaceElement> notes(String input) {
        List<WorkspaceElement> elements = new ArrayList<>();
        for (int i = 0; i < input.length();) {
            int end = Math.min(input.length(), i + 2000);
            if (end < input.length() && Character.isHighSurrogate(input.charAt(end - 1))) end--;
            elements.add(new WorkspaceElement("input-" + i, "TEXT", 100d, 60d + elements.size() * 200,
                    null, null, null, input.substring(i, end), null, null, null, null, null));
            i = end;
        }
        return elements;
    }

    private static class Scene {
        final List<WorkspaceElement> elements = new ArrayList<>();
        boolean invalid;
        int arrays, strings, variables;
        double y = 72;

        void variable(String name, String value) {
            if (value.length() > 200) {
                characters(name, value);
                return;
            }
            if (name == null) name = "x" + (++variables == 1 ? "" : variables);
            elements.add(new WorkspaceElement("input-" + elements.size(), "VARIABLE", 140d, y,
                    name, null, value, null, null, null, null, null, null));
            y += 66;
        }

        void characters(String name, String text) {
            if (name == null) name = "s" + (++strings == 1 ? "" : strings);
            array(name, text.codePoints().mapToObj(Character::toString).toList());
        }

        void array(String name, List<?> values) {
            if (name == null) name = "arr" + (++arrays == 1 ? "" : arrays);
            for (int i = 0; i == 0 || i < values.size(); i += 100) {
                List<Object> cells = new ArrayList<>(values.subList(i, Math.min(i + 100, values.size())));
                for (Object item : cells) {
                    if (item instanceof Boolean || item instanceof String s && s.length() <= 100) continue;
                    if (item instanceof Number n && Math.abs(n.doubleValue()) <= 9007199254740991L) continue;
                    invalid = true;
                    return;
                }
                elements.add(new WorkspaceElement("input-" + elements.size(), "ARRAY", 140d, y,
                        i == 0 ? name : name + "+" + i, cells, null, null, null, null, null, null, null));
                y += 86;
            }
        }
    }
}
