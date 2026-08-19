package com.career.interview.assistant.exception;

public class APIException extends RuntimeException {

    public String message;

    public APIException(String message) {
        super(message);
        this.message=message;
    }
}