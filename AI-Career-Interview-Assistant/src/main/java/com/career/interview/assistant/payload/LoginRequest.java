package com.career.interview.assistant.payload;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LoginRequest {

    @Email(message = "demo123@gmail.com <-- format mandatory!!")
    @NotBlank(message = "Email is required!!")
    private String email;

    @NotBlank(message = "Password is required!!")
    @Size(min = 8,max = 15,message = "Set password upto 15 digit!!")
    @Pattern(regexp = "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$"
            ,message = "Password contains must be at least one lowercase, uppercase, number and special characters!!")
    private String password;
}