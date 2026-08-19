package com.career.interview.assistant.enums;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import static com.career.interview.assistant.enums.Authority.*;

@Getter
@RequiredArgsConstructor
public enum Roles {

    USER(Set.of(USER_CREATE,USER_READ,USER_UPDATE,USER_DELETE)),
    ADMIN(Set.of(ADMIN_CREATE,ADMIN_READ,ADMIN_UPDATE,ADMIN_DELETE)),
    CASHIER(Set.of(CASHIER_CREATE,CASHIER_READ,CASHIER_UPDATE,CASHIER_DELETE)),
    BRANCH_MANAGER(Set.of(BRANCH_CREATE,BRANCH_READ,BRANCH_UPDATE,BRANCH_DELETE)),
    STORE_MANAGER(Set.of(STORE_CREATE,STORE_READ,STORE_UPDATE,STORE_DELETE));

    private final Set<Authority> setAuthority;

    public List<SimpleGrantedAuthority> getAuthorities(){

        List<SimpleGrantedAuthority> authorities =
                new ArrayList<>(getSetAuthority().stream()
                        .map(permission -> new SimpleGrantedAuthority(permission.name()))
                        .toList());

        authorities.add(new SimpleGrantedAuthority("ROLE_" + this.name()));
        return authorities;
    }
}