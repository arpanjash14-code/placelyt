package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.ForgotPasswordRequest;
import com.placelyt.placelyt.dto.LoginRequest;
import com.placelyt.placelyt.dto.LoginResponse;
import com.placelyt.placelyt.dto.MessageResponse;
import com.placelyt.placelyt.dto.ResetPasswordRequest;
import com.placelyt.placelyt.service.AuthenticationService;
import com.placelyt.placelyt.service.PasswordResetService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationService authenticationService;
    private final PasswordResetService passwordResetService;

    public AuthController(
            AuthenticationService authenticationService,
            PasswordResetService passwordResetService
    ) {
        this.authenticationService = authenticationService;
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(
            @Valid @RequestBody LoginRequest request
    ) {
        return ResponseEntity.ok(
                authenticationService.login(request)
        );
    }

    @PostMapping("/demo")
    public ResponseEntity<LoginResponse> loginDemo() {
        return ResponseEntity.ok(
                authenticationService.loginDemo()
        );
    }

    @PostMapping("/demo/recruiter")
    public ResponseEntity<LoginResponse> loginRecruiterDemo() {
        return ResponseEntity.ok(
                authenticationService.loginRecruiterDemo()
        );
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<MessageResponse> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request
    ) {
        return ResponseEntity.ok(
                passwordResetService.requestPasswordReset(request.getEmail())
        );
    }

    @PostMapping("/reset-password")
    public ResponseEntity<MessageResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        return ResponseEntity.ok(
                passwordResetService.resetPassword(
                        request.getToken(),
                        request.getNewPassword()
                )
        );
    }
}