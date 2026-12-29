package com.simbank.onlinebanking.controller;

import com.simbank.onlinebanking.dto.ApiMessageResponse;
import com.simbank.onlinebanking.dto.ChangePasswordRequest;
import com.simbank.onlinebanking.dto.ProfileResponse;
import com.simbank.onlinebanking.dto.UpdateProfileRequest;
import com.simbank.onlinebanking.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @PutMapping
    public ResponseEntity<ProfileResponse> updateProfile(
            Authentication authentication,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return ResponseEntity.ok(profileService.updateProfile(authentication.getName(), request));
    }

    @PutMapping("/password")
    public ResponseEntity<ApiMessageResponse> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        profileService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(new ApiMessageResponse("Password updated successfully!"));
    }
}
