package com.markethub.admin;

import com.markethub.user.User;
import com.markethub.user.UserRepository;
import com.markethub.user.UserRole;
import com.markethub.user.UserStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.regex.Pattern;

@Component
public class InitialAdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(InitialAdminBootstrap.class);
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public InitialAdminBootstrap(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${INITIAL_ADMIN_EMAIL:}") String email,
            @Value("${INITIAL_ADMIN_PASSWORD:}") String password) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        this.password = password == null ? "" : password;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments arguments) {
        boolean hasEmail = !email.isBlank();
        boolean hasPassword = !password.isBlank();
        if (!hasEmail && !hasPassword) {
            return;
        }
        if (!hasEmail || !hasPassword) {
            throw new IllegalStateException(
                    "INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be provided together");
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalStateException("INITIAL_ADMIN_EMAIL must be a valid email address");
        }
        if (password.length() < 12 || password.length() > 72
                || password.chars().noneMatch(Character::isLetter)
                || password.chars().noneMatch(Character::isDigit)) {
            throw new IllegalStateException(
                    "INITIAL_ADMIN_PASSWORD must contain 12-72 characters with at least one letter and one digit");
        }

        if (userRepository.countByRole(UserRole.ADMIN) > 0) {
            log.info("Administrator bootstrap skipped because an administrator already exists");
            return;
        }
        if (userRepository.existsByEmail(email)) {
            throw new IllegalStateException(
                    "INITIAL_ADMIN_EMAIL already belongs to a non-administrator account");
        }

        User administrator = new User(
                "System",
                "Administrator",
                email,
                passwordEncoder.encode(password),
                UserRole.ADMIN);
        administrator.setStatus(UserStatus.ACTIVE);
        userRepository.saveAndFlush(administrator);
        log.info("Initial administrator account created; remove the bootstrap environment variables");
    }
}
