package com.career.interview.assistant.response;

import lombok.AllArgsConstructor;
import lombok.Data;


@AllArgsConstructor
@Data
public class ApiResponse {

    private String message;
    private boolean status;
}
