package com.career.interview.assistant.exception;
import com.career.interview.assistant.response.ApiResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class MyGlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse> handleResourceNotFoundException(ResourceNotFoundException r1){
        String message= r1.getMessage();
        ApiResponse apiResponse = new ApiResponse(message,false);
        return new ResponseEntity<>(apiResponse, HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(APIException.class)
    public ResponseEntity<ApiResponse> handleAPIException(APIException apiException){
        String message = apiException.getMessage();
        log.error("Error message is : {}",message);
        ApiResponse apiResponse = new ApiResponse(message,false);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(apiResponse);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String,String>> handleMethodArgumentNotValidException(MethodArgumentNotValidException  m1){

        Map<String,String> map = new HashMap<>();

        m1.getBindingResult().getFieldErrors().forEach(error -> {

            String field = error.getField();
            String message = error.getDefaultMessage();
            map.put(field,message);
        });
        return new ResponseEntity<>(map,HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse> handleDataIntegrityViolationException(DataIntegrityViolationException  d1){

        String message = d1.getMessage();
        ApiResponse apiResponse = new ApiResponse(message,false);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(apiResponse);
    }

    @ExceptionHandler(UserNotRegisterException.class)
    public ResponseEntity<ApiResponse> handleUserNotRegisterException(UserNotRegisterException  u1){

        String message = u1.getMessage();
        ApiResponse apiResponse = new ApiResponse(message,false);
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(apiResponse);
    }
}