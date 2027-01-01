package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.LoginRequest;
import com.placelyt.placelyt.dto.LoginResponse;
import com.placelyt.placelyt.exception.InvalidCredentialsException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
public class AuthenticationService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;
    private final boolean demoEnabled;
    private final String demoEmail;
    private final String recruiterDemoEmail;

    public AuthenticationService(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            CustomUserDetailsService customUserDetailsService,
            @Value("${app.demo.enabled:true}") boolean demoEnabled,
            @Value("${app.demo.email:demo@placelyt.dev}") String demoEmail,
            @Value("${app.demo.recruiter-email:recruiter-demo@placelyt.dev}") String recruiterDemoEmail
    ) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.customUserDetailsService = customUserDetailsService;
        this.demoEnabled = demoEnabled;
        this.demoEmail = demoEmail;
        this.recruiterDemoEmail = recruiterDemoEmail;
    }

    public LoginResponse login(LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.getEmail(),
                            request.getPassword()
                    )
            );

            UserDetails userDetails = (UserDetails) authentication.getPrincipal();
            String token = jwtService.generateToken(userDetails);
            return new LoginResponse(token);

        } catch (BadCredentialsException exception) {
            throw new InvalidCredentialsException("Invalid email or password");
        }
    }

    public LoginResponse loginDemo() {
        return issueDemoToken(demoEmail);
    }

    public LoginResponse loginRecruiterDemo() {
        return issueDemoToken(recruiterDemoEmail);
    }

    private LoginResponse issueDemoToken(String email) {
        if (!demoEnabled) {
            throw new InvalidCredentialsException("Demo login is disabled");
        }
        UserDetails userDetails = customUserDetailsService.loadUserByUsername(email);
        String token = jwtService.generateToken(userDetails);
        return new LoginResponse(token);
    }
}