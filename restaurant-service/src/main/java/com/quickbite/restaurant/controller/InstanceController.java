package com.quickbite.restaurant.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.cloud.netflix.eureka.EurekaInstanceConfigBean;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class InstanceController {

    private final EurekaInstanceConfigBean instance;

    public InstanceController(EurekaInstanceConfigBean instance) {
        this.instance = instance;
    }

    @GetMapping("/api/restaurants/instance")
    public ResponseEntity<InstanceInfo> identify(HttpServletRequest request) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(new InstanceInfo(instance.getAppname(), instance.getInstanceId(), request.getLocalPort()));
    }

    public record InstanceInfo(String service, String instanceId, int port) {}
}
