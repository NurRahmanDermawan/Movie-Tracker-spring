package com.maman.controller;

import com.maman.dto.MovieResponse;
import com.maman.service.PosterService;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/movies")
public class PosterController {

    private final PosterService posterService;

    public PosterController(PosterService posterService) {
        this.posterService = posterService;
    }

    @PostMapping(value = "/{id}/poster", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public MovieResponse upload(Authentication auth,
                                @PathVariable Long id,
                                @RequestParam("file") MultipartFile file) {
        return posterService.uploadPoster(auth.getName(), id, file);
    }
}