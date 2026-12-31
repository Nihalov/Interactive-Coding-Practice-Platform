package com.nihal.codearena.problem.dto;

import com.nihal.codearena.problem.entity.Difficulty;
import com.nihal.codearena.problem.entity.InputField;
import java.util.List;

import java.time.LocalDateTime;

public record ProblemResponse(
        Long id,
        String title,
        String slug,
        String description,
        Difficulty difficulty,
        LocalDateTime createdAt,
        List<InputField> inputs
) {}
