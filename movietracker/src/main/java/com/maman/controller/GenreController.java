package com.maman.controller;

import com.maman.entity.Genre;
import com.maman.repository.GenreRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/genres")
public class GenreController {

    private final GenreRepository genreRepository;

    public GenreController(GenreRepository genreRepository) {
        this.genreRepository = genreRepository;
    }

    @GetMapping
    public List<String> list() {
        return genreRepository.findAll().stream()
                .map(Genre::getName)
                .sorted()
                .toList();
    }
}