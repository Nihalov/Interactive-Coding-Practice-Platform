package com.nihal.codearena.problem.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

@Converter
public class InputFieldsConverter implements AttributeConverter<List<InputField>, String> {
    private static final JsonMapper JSON = JsonMapper.builder().build();

    @Override
    public String convertToDatabaseColumn(List<InputField> fields) {
        return fields == null ? null : JSON.writeValueAsString(fields);
    }

    @Override
    public List<InputField> convertToEntityAttribute(String json) {
        return json == null ? null : List.of(JSON.readValue(json, InputField[].class));
    }
}
