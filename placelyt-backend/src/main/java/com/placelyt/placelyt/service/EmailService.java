package com.placelyt.placelyt.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:}")
    private String fromEmail;

    @Value("${app.frontend.base-url:http://localhost:5173}")
    private String frontendBaseUrl;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendVerificationEmail(String recipientEmail, String token) {
        String verificationUrl = frontendBaseUrl
                + "/verify-email?token="
                + token;

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(fromEmail);
        message.setTo(recipientEmail);
        message.setSubject("Verify your Placelyt recruiter account");

        message.setText(
                "Hello,\n\n"
                + "Thank you for registering as a recruiter on Placelyt.\n\n"
                + "Please verify your company email by opening this link:\n"
                + verificationUrl
                + "\n\n"
                + "This verification link expires in 30 minutes "
                + "and can only be used once.\n\n"
                + "Email verification does not automatically approve "
                + "your recruiter account. Admin approval is also required.\n\n"
                + "If you did not request this registration, "
                + "you can ignore this email.\n\n"
                + "Regards,\n"
                + "Placelyt Team"
        );

        mailSender.send(message);
    }

    public void sendPasswordResetEmail(String recipientEmail, String token) {
        String resetUrl = frontendBaseUrl + "/reset-password?token=" + token;

        if (fromEmail == null || fromEmail.isBlank()) {
            logger.warn(
                    "[DEV MAIL FALLBACK] SMTP not configured. Password reset link for {}: {}",
                    recipientEmail,
                    resetUrl
            );
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(recipientEmail);
        message.setSubject("Reset your Placelyt password");
        message.setText(
                "Hello,\n\n"
                + "We received a request to reset your Placelyt password.\n\n"
                + "Open the link below to choose a new password:\n"
                + resetUrl
                + "\n\n"
                + "This link expires in 15 minutes and can only be used once.\n\n"
                + "If you did not request a password reset, you can safely ignore this email.\n\n"
                + "Regards,\n"
                + "Placelyt Team"
        );

        try {
            mailSender.send(message);
        } catch (MailException ex) {
            logger.warn(
                    "[DEV MAIL FALLBACK] Failed to send reset email to {} ({}). Reset link: {}",
                    recipientEmail,
                    ex.getMessage(),
                    resetUrl
            );
        }
    }

    public boolean sendNotificationEmail(
            String recipientEmail,
            String subject,
            String body) {
        if (recipientEmail == null || recipientEmail.isBlank()) {
            return false;
        }

        if (fromEmail == null || fromEmail.isBlank()) {
            logger.info(
                    "[DEV MAIL FALLBACK] Notification email for {} | Subject: {} | Body: {}",
                    recipientEmail,
                    subject,
                    body
            );
            return false;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromEmail);
        message.setTo(recipientEmail);
        message.setSubject("[Placelyt] " + subject);
        message.setText(
                body
                + "\n\nView all updates in your Placelyt Inbox:\n"
                + frontendBaseUrl + "/inbox"
                + "\n\nRegards,\nPlacelyt Team"
        );

        try {
            mailSender.send(message);
            return true;
        } catch (MailException ex) {
            logger.warn(
                    "[DEV MAIL FALLBACK] Failed to send notification email to {} ({}). Subject: {}",
                    recipientEmail,
                    ex.getMessage(),
                    subject
            );
            return false;
        }
    }
}