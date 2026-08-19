package com.career.interview.assistant.payload;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ResetPasswordRequest {

    @Email(message = "demo123@gmail.com <-- format mandatory!!")
    @NotBlank(message = "Email is required!!")
    private String email;

    @Pattern(regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$"
            ,message = "New password contains must be at least one lowercase, uppercase, number and special characters!!")
    @NotBlank(message = "New password must not be blank!!")
    @Size(min = 8,message = "New password must be contains min 8 characters!!")
    private String newPassword;

    @Pattern(regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$"
            ,message = "New password contains must be at least one lowercase, uppercase, number and special characters!!")
    @NotBlank(message = "New password must not be blank!!")
    @Size(min = 8,max = 15, message = "New password must be contains min 8 characters!!")
    private String confirmPassword;
}