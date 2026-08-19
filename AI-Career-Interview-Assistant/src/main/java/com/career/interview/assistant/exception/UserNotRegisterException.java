package com.career.interview.assistant.exception;

public class UserNotRegisterException extends RuntimeException {

    public String message;

    public UserNotRegisterException(String message) {
        super(String.format("%s",message));
        this.message = message;
    }
}