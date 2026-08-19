package com.career.interview.assistant.payload;

import com.career.interview.assistant.enums.Roles;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RegisterRequest {

    private Long id;

    @Pattern(
            regexp = "^[A-Za-z0-9_]{3,30}$",
            message = "Username must contain only letters, numbers, and underscores (3-30 characters)!"
    )
    @NotBlank(message = "Username must be required!!!")
    private String userName;

    @Email(message = "demo123@gmail.com <-- format mandatory!!")
    @NotBlank(message = "Email is required!!")
    private String email;

    @NotBlank(message = "Password is required!!")
    @Size(min = 4,max = 15,message = "Set password upto 10 digit!!")
    @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d)[A-Za-z\\d@#$%^&+=!]*$",
            message = "Password must contain at least one letter and one number!!")
    private String password;

    @NotBlank(message = "Phone number must be required!!")
    @Pattern(
            regexp = "^\\+91[6-9]\\d{9}$",
            message = "Phone number must be a valid Indian mobile number with +91!"
    )
    private String phoneNumber;
}