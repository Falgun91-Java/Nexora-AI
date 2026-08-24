package com.career.interview.assistant.exception;

public class ResourceNotFoundException extends RuntimeException{

    public String resourceName;
    public String filed;
    public Long filedId;
    public String filedName;

    public ResourceNotFoundException(String resourceName,String filed,Long filedId){
        super(String.format("%s not found with %s: %d",resourceName,filed,filedId));
        this.resourceName=resourceName;
        this.filed=filed;
        this.filedId=filedId;
    }

    public ResourceNotFoundException(String resourceName,String filed,String filedName){
        super(String.format("%s not found with %s: %s",resourceName,filed,filedName));
        this.resourceName=resourceName;
        this.filed=filed;
        this.filedName=filedName;
    }

    public ResourceNotFoundException(String resourceName){
        super(String.format("%s not found!!",resourceName));
        this.resourceName=resourceName;
    }
}