package com.maman.service;

import com.maman.dto.AuthResponse;
import com.maman.dto.ForgotPasswordRequest;
import com.maman.dto.LoginRequest;
import com.maman.dto.RegisterRequest;
import com.maman.entity.User;
import com.maman.repository.UserRepository;
import com.maman.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByUsername(req.username())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username sudah dipakai");
        }

        User user = new User();
        user.setUsername(req.username());
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setSecretPin(passwordEncoder.encode(req.secretPin()));
        userRepository.save(user);

        return new AuthResponse(jwtUtil.generateToken(user.getUsername()), user.getUsername());
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByUsername(req.username())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Username atau password salah"));

        if (!passwordEncoder.matches(req.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Username atau password salah");
        }

        return new AuthResponse(jwtUtil.generateToken(user.getUsername()), user.getUsername());
    }

    public void resetPassword(ForgotPasswordRequest req) {
        User user = userRepository.findByUsername(req.username())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Username atau Secret PIN salah"));

        if (user.getSecretPin() == null
                || !passwordEncoder.matches(req.secretPin(), user.getSecretPin())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username atau Secret PIN salah");
        }

        user.setPassword(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }
}