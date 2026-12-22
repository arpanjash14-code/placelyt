package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.LoginRequest;
import com.placelyt.placelyt.dto.LoginResponse;
import com.placelyt.placelyt.service.AuthenticationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationService authenticationService;

    public AuthController(AuthenticationService authenticationService) {
        this.authenticationService = authenticationService;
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
}