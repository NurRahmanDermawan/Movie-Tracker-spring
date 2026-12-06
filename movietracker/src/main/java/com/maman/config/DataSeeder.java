package com.maman.config;

import com.maman.entity.Genre;
import com.maman.repository.GenreRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final List<String> DEFAULT_GENRES = List.of(
            "Action", "Sci-Fi", "Drama", "Comedy", "Thriller", "Animation",
            "Adventure", "Romance", "Horror", "Fantasy", "Mystery", "Crime"
    );

    private final GenreRepository genreRepository;

    public DataSeeder(GenreRepository genreRepository) {
        this.genreRepository = genreRepository;
    }

    @Override
    public void run(String... args) {
        Set<String> existing = genreRepository.findAll().stream()
                .map(Genre::getName)
                .collect(Collectors.toSet());

        for (String name : DEFAULT_GENRES) {
            if (!existing.contains(name)) {
                Genre genre = new Genre();
                genre.setName(name);
                genreRepository.save(genre);
            }
        }
    }
}