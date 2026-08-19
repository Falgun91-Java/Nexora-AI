package com.career.interview.assistant.config;

import com.career.interview.assistant.payload.UserProfileDTO;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.*;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Configuration
public class RedisConfig {

    // 1. Production Grade Generic Serializer with proper polymorphic typing
    @Bean
    public RedisSerializer<Object> jsonRedisSerializer(ObjectMapper objectMapper) {

        // We activate Default Typing on the ObjectMapper so it forcibly records
        // the full package class name inside the JSON structure for custom POJOs.
        ObjectMapper clonedMapper = objectMapper.copy();
        clonedMapper.activateDefaultTyping(clonedMapper.getPolymorphicTypeValidator(),
                ObjectMapper.DefaultTyping.NON_FINAL);

        return new GenericJackson2JsonRedisSerializer(clonedMapper);
    }

    @Bean
    public RedisTemplate<String, Object> redisTemplate(
            RedisConnectionFactory redisConnectionFactory) {

        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(redisConnectionFactory);

        template.setKeySerializer(new StringRedisSerializer());
        template.setHashKeySerializer(new StringRedisSerializer());

        template.afterPropertiesSet();
        return template;
    }

    @Bean
    public RedisCacheManager redisCacheManager(
            RedisConnectionFactory redisConnectionFactory,
            RedisSerializer<Object> jsonRedisSerializer) {

        // 1. Default setup for generic caching scopes
        RedisCacheConfiguration defaultCacheConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .disableCachingNullValues()
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(jsonRedisSerializer));


        // 2. NEW: Use JacksonJsonRedisSerializer instead of Jackson2JsonRedisSerializer
        // Typed serializer for this special guest.
        // We are using this configuration when Millions of users dependent on each other, it means
        // for the comman feature used by millions of user.
//        JacksonJsonRedisSerializer<AvgRatingDTO> avgRateSerializer =
//                new JacksonJsonRedisSerializer<>(AvgRatingDTO.class);
//
//        JacksonJsonRedisSerializer<TopRateDTOProjection> topRateSerializer =
//                new JacksonJsonRedisSerializer<>(TopRateDTOProjection.class);

        JacksonJsonRedisSerializer<UserProfileDTO> userProfileSerializer =
                new JacksonJsonRedisSerializer<>(UserProfileDTO.class);

        RedisCacheConfiguration userProfileCacheConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofMinutes(30))
                .disableCachingNullValues()
                .serializeValuesWith(RedisSerializationContext.
                        SerializationPair.fromSerializer(userProfileSerializer));

//        RedisCacheConfiguration avgRateCacheConfig = RedisCacheConfiguration.defaultCacheConfig()
//                .entryTtl(Duration.ofMinutes(30))
//                .disableCachingNullValues()
//                .serializeValuesWith(RedisSerializationContext.SerializationPair
//                        .fromSerializer(avgRateSerializer));
//
//        RedisCacheConfiguration topRateCacheConfig = RedisCacheConfiguration.defaultCacheConfig()
//                .entryTtl(Duration.ofMinutes(30))
//                .disableCachingNullValues()
//                .serializeValuesWith(RedisSerializationContext.SerializationPair
//                        .fromSerializer(topRateSerializer));

        Map<String, RedisCacheConfiguration> customConfigs = new HashMap<>();
//        customConfigs.put("AVG_RATE", avgRateCacheConfig);
//        customConfigs.put("TOP_RATE",topRateCacheConfig);
        customConfigs.put("USER_PROFILE",userProfileCacheConfig);

        return RedisCacheManager.builder(redisConnectionFactory)
                .cacheDefaults(defaultCacheConfig)
                .withInitialCacheConfigurations(customConfigs)
                .build();
    }

    @Bean
    public ObjectMapper objectMapper(){
        return new ObjectMapper();
    }
}