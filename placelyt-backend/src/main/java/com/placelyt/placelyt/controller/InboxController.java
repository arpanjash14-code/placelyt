package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.InboxMessageResponse;
import com.placelyt.placelyt.service.InboxService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inbox")
public class InboxController {

    private final InboxService inboxService;

    public InboxController(InboxService inboxService) {
        this.inboxService = inboxService;
    }

    @GetMapping
    public ResponseEntity<List<InboxMessageResponse>> getMyMessages() {
        return ResponseEntity.ok(inboxService.getMyMessages());
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        return ResponseEntity.ok(Map.of("unreadCount", inboxService.getUnreadCount()));
    }

    @PatchMapping("/{messageId}/read")
    public ResponseEntity<InboxMessageResponse> markAsRead(@PathVariable Long messageId) {
        return ResponseEntity.ok(inboxService.markAsRead(messageId));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Long>> markAllAsRead() {
        inboxService.markAllAsRead();
        return ResponseEntity.ok(Map.of("unreadCount", 0L));
    }
}
