package com.career.interview.assistant.payload;

import lombok.Data;

import java.time.LocalTime;

@Data
public class UserImageResponse {

    private Long id;
    private String image;
    private LocalTime lastUploadedTime;
}