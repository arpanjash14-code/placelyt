package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.MessageResponse;
import com.placelyt.placelyt.entity.User;
import com.placelyt.placelyt.exception.InvalidPasswordResetTokenException;
import com.placelyt.placelyt.repository.UserRepository;
import com.placelyt.placelyt.util.EmailVerificationTokenUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Locale;

@Service
public class PasswordResetService {

    private static final int RESET_TOKEN_EXPIRY_MINUTES = 15;
    private static final String GENERIC_FORGOT_MESSAGE =
            "If an account exists for that email, a password reset link has been sent.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final String demoEmail;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService,
            @Value("${app.demo.email:demo@placelyt.dev}") String demoEmail
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.demoEmail = demoEmail;
    }

    @Transactional
    public MessageResponse requestPasswordReset(String rawEmail) {
        if (rawEmail == null || rawEmail.isBlank()) {
            return new MessageResponse(GENERIC_FORGOT_MESSAGE);
        }

        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);

        // Protect the shared demo account from password resets.
        if (normalizedEmail.equalsIgnoreCase(demoEmail)) {
            return new MessageResponse(GENERIC_FORGOT_MESSAGE);
        }

        userRepository.findByEmail(normalizedEmail).ifPresent(user -> {
            String rawToken = EmailVerificationTokenUtils.generateToken();
            String tokenHash = EmailVerificationTokenUtils.hashToken(rawToken);

            user.setPasswordResetTokenHash(tokenHash);
            user.setPasswordResetTokenExpiresAt(
                    LocalDateTime.now().plusMinutes(RESET_TOKEN_EXPIRY_MINUTES)
            );
            userRepository.save(user);

            emailService.sendPasswordResetEmail(user.getEmail(), rawToken);
        });

        return new MessageResponse(GENERIC_FORGOT_MESSAGE);
    }

    @Transactional
    public MessageResponse resetPassword(String rawToken, String newPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new InvalidPasswordResetTokenException(
                    "Invalid or expired password reset link."
            );
        }

        String tokenHash = EmailVerificationTokenUtils.hashToken(rawToken.trim());

        User user = userRepository.findByPasswordResetTokenHash(tokenHash)
                .orElseThrow(() -> new InvalidPasswordResetTokenException(
                        "Invalid or expired password reset link."
                ));

        LocalDateTime expiresAt = user.getPasswordResetTokenExpiresAt();
        if (expiresAt == null || !expiresAt.isAfter(LocalDateTime.now())) {
            user.setPasswordResetTokenHash(null);
            user.setPasswordResetTokenExpiresAt(null);
            userRepository.save(user);
            throw new InvalidPasswordResetTokenException(
                    "This password reset link has expired. Please request a new one."
            );
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setPasswordResetTokenHash(null);
        user.setPasswordResetTokenExpiresAt(null);
        userRepository.save(user);

        return new MessageResponse(
                "Your password has been reset successfully. You can now sign in."
        );
    }
}