package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.InboxMessageResponse;
import com.placelyt.placelyt.entity.InboxMessage;
import com.placelyt.placelyt.entity.InboxMessageType;
import com.placelyt.placelyt.entity.User;
import com.placelyt.placelyt.repository.InboxMessageRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class InboxService {

    private final InboxMessageRepository inboxMessageRepository;
    private final AuthenticatedUserService authenticatedUserService;
    private final EmailService emailService;
    private final String demoEmail;

    public InboxService(
            InboxMessageRepository inboxMessageRepository,
            AuthenticatedUserService authenticatedUserService,
            EmailService emailService,
            @Value("${app.demo.email:demo@placelyt.dev}") String demoEmail) {
        this.inboxMessageRepository = inboxMessageRepository;
        this.authenticatedUserService = authenticatedUserService;
        this.emailService = emailService;
        this.demoEmail = demoEmail;
    }

    @Transactional
    public InboxMessageResponse sendDualChannelMessage(
            User recipient,
            String senderName,
            String title,
            String body,
            InboxMessageType type,
            Long relatedApplicationId,
            Long relatedJobId) {

        boolean emailDelivered = emailService.sendNotificationEmail(
                recipient.getEmail(),
                title,
                body
        );

        InboxMessage message = new InboxMessage();
        message.setUser(recipient);
        message.setSenderName(senderName != null && !senderName.isBlank() ? senderName : "Placelyt");
        message.setTitle(title);
        message.setBody(body);
        message.setType(type != null ? type : InboxMessageType.SYSTEM);
        message.setRelatedApplicationId(relatedApplicationId);
        message.setRelatedJobId(relatedJobId);
        message.setRead(false);
        message.setEmailDelivered(emailDelivered);
        message.setCreatedAt(LocalDateTime.now());

        return toResponse(inboxMessageRepository.save(message));
    }

    @Transactional
    public List<InboxMessageResponse> getMyMessages() {
        User currentUser = authenticatedUserService.getCurrentUser();
        seedDemoMessagesIfEmpty(currentUser);

        return inboxMessageRepository
                .findByUserIdOrderByCreatedAtDesc(currentUser.getId())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public long getUnreadCount() {
        User currentUser = authenticatedUserService.getCurrentUser();
        seedDemoMessagesIfEmpty(currentUser);
        return inboxMessageRepository.countByUserIdAndReadFalse(currentUser.getId());
    }

    @Transactional
    public InboxMessageResponse markAsRead(Long messageId) {
        User currentUser = authenticatedUserService.getCurrentUser();

        InboxMessage message = inboxMessageRepository
                .findByIdAndUserId(messageId, currentUser.getId())
                .orElseThrow(() -> new IllegalArgumentException("Inbox message not found"));

        if (!message.isRead()) {
            message.setRead(true);
            message = inboxMessageRepository.save(message);
        }

        return toResponse(message);
    }

    @Transactional
    public void markAllAsRead() {
        User currentUser = authenticatedUserService.getCurrentUser();
        List<InboxMessage> messages = inboxMessageRepository
                .findByUserIdOrderByCreatedAtDesc(currentUser.getId());

        boolean changed = false;
        for (InboxMessage message : messages) {
            if (!message.isRead()) {
                message.setRead(true);
                changed = true;
            }
        }
        if (changed) {
            inboxMessageRepository.saveAll(messages);
        }
    }

    @Transactional
    public void sendProfileOnboardingNudge(User student) {
        if (student == null || student.getId() == null) {
            return;
        }
        InboxMessage nudge = new InboxMessage();
        nudge.setUser(student);
        nudge.setSenderName("Placelyt Placement Desk");
        nudge.setTitle("Complete your profile to unlock AI recommendations & Verified badge");
        nudge.setBody(
                "Finish your profile (education, CGPA, skills, and preferences) to unlock personalized "
                + "AI career recommendations, readiness scores, and roadmaps. Add your 10th, 12th, and "
                + "latest semester marksheets (plus photo & college ID) in Documents & Verification "
                + "to earn your Verified Student badge."
        );
        nudge.setType(InboxMessageType.PROFILE_NUDGE);
        nudge.setRead(false);
        nudge.setEmailDelivered(false);
        nudge.setCreatedAt(LocalDateTime.now());
        inboxMessageRepository.save(nudge);
    }

    private void seedDemoMessagesIfEmpty(User user) {
        if (inboxMessageRepository.countByUserId(user.getId()) > 0) {
            return;
        }
        if (demoEmail == null || !demoEmail.equalsIgnoreCase(user.getEmail())) {
            if ("STUDENT".equalsIgnoreCase(user.getRole())) {
                sendProfileOnboardingNudge(user);
            }
            return;
        }

        InboxMessage welcome = new InboxMessage();
        welcome.setUser(user);
        welcome.setSenderName("Placelyt Placement Desk");
        welcome.setTitle("Welcome to your Placelyt Inbox");
        welcome.setBody(
                "Application confirmations, recruiter stage updates, and interview invitations "
                + "are delivered here alongside email notifications so you never miss a milestone."
        );
        welcome.setType(InboxMessageType.SYSTEM);
        welcome.setRead(true);
        welcome.setEmailDelivered(true);
        welcome.setCreatedAt(LocalDateTime.now().minusDays(3));

        InboxMessage statusUpdate = new InboxMessage();
        statusUpdate.setUser(user);
        statusUpdate.setSenderName("Recruiting Team");
        statusUpdate.setTitle("Application moved to Shortlisted");
        statusUpdate.setBody(
                "Great news! Your profile and skills cleared the initial screening round. "
                + "Keep an eye on your Applications tracker and Inbox for upcoming interview slots."
        );
        statusUpdate.setType(InboxMessageType.APPLICATION_STATUS_UPDATE);
        statusUpdate.setRead(false);
        statusUpdate.setEmailDelivered(true);
        statusUpdate.setCreatedAt(LocalDateTime.now().minusHours(5));

        inboxMessageRepository.saveAll(List.of(welcome, statusUpdate));
    }

    private InboxMessageResponse toResponse(InboxMessage message) {
        return new InboxMessageResponse(
                message.getId(),
                message.getSenderName(),
                message.getTitle(),
                message.getBody(),
                message.getType(),
                message.getRelatedApplicationId(),
                message.getRelatedJobId(),
                message.isRead(),
                message.isEmailDelivered(),
                message.getCreatedAt()
        );
    }
}
