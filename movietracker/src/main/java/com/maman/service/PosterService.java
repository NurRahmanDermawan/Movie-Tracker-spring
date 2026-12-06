package com.maman.service;

import com.maman.dto.MovieResponse;
import com.maman.entity.Title;
import com.maman.entity.User;
import com.maman.entity.UserWatchlist;
import com.maman.repository.TitleRepository;
import com.maman.repository.UserRepository;
import com.maman.repository.UserWatchlistRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class PosterService {

    private static final String URL_PREFIX = "/uploads/";
    private static final Set<String> ALLOWED_EXTENSIONS =
            Set.of("jpg", "jpeg", "png", "gif", "webp");

    private final Path uploadPath;
    private final UserRepository userRepository;
    private final UserWatchlistRepository watchlistRepository;
    private final TitleRepository titleRepository;
    private final MovieService movieService;

    public PosterService(@Value("${app.upload-dir}") String uploadDir,
                         UserRepository userRepository,
                         UserWatchlistRepository watchlistRepository,
                         TitleRepository titleRepository,
                         MovieService movieService) {
        this.uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.userRepository = userRepository;
        this.watchlistRepository = watchlistRepository;
        this.titleRepository = titleRepository;
        this.movieService = movieService;
    }

    @Transactional
    public MovieResponse uploadPoster(String username, Long watchlistId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File poster wajib dipilih");
        }

        String original = StringUtils.cleanPath(
                file.getOriginalFilename() == null ? "" : file.getOriginalFilename());
        String ext = StringUtils.getFilenameExtension(original);
        String contentType = file.getContentType();

        if (ext == null
                || !ALLOWED_EXTENSIONS.contains(ext.toLowerCase(Locale.ROOT))
                || contentType == null
                || !contentType.startsWith("image/")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Poster harus berupa gambar JPG, PNG, GIF, atau WEBP");
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "User tidak ditemukan"));

        UserWatchlist watchlist = watchlistRepository.findByIdAndUserId(watchlistId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Film tidak ditemukan"));

        String fileName = UUID.randomUUID() + "." + ext.toLowerCase(Locale.ROOT);
        Path target = uploadPath.resolve(fileName).normalize();

        if (!target.startsWith(uploadPath)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nama file tidak valid");
        }

        try {
            Files.createDirectories(uploadPath);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR, "Gagal menyimpan poster");
        }

        Title title = watchlist.getTitle();
        deleteOldPoster(title.getPosterUrl());
        title.setPosterUrl(URL_PREFIX + fileName);
        titleRepository.save(title);

        return movieService.get(username, watchlistId);
    }

    private void deleteOldPoster(String oldUrl) {
        if (oldUrl == null || !oldUrl.startsWith(URL_PREFIX)) {
            return;
        }
        Path old = uploadPath.resolve(oldUrl.substring(URL_PREFIX.length())).normalize();
        if (!old.startsWith(uploadPath)) {
            return;
        }
        try {
            Files.deleteIfExists(old);
        } catch (IOException ignored) {
            // kalau gagal dihapus, tidak apa-apa
        }
    }
}