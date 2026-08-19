package com.career.interview.assistant.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum Authority {

    USER_CREATE("user:create"),
    USER_READ("user:read"),
    USER_UPDATE("user:update"),
    USER_DELETE("user:delete"),

    ADMIN_CREATE("admin:create"),
    ADMIN_READ("admin:read"),
    ADMIN_UPDATE("admin:update"),
    ADMIN_DELETE("admin:delete"),

    CASHIER_CREATE("cashier:create"),
    CASHIER_READ("cashier:read"),
    CASHIER_UPDATE("cashier:update"),
    CASHIER_DELETE("cashier:delete"),

    BRANCH_CREATE("branch:create"),
    BRANCH_READ("branch:read"),
    BRANCH_UPDATE("branch:update"),
    BRANCH_DELETE("branch:delete"),

    STORE_CREATE("store:create"),
    STORE_READ("store:read"),
    STORE_UPDATE("store:update"),
    STORE_DELETE("store:delete");

    private final String permission;
}