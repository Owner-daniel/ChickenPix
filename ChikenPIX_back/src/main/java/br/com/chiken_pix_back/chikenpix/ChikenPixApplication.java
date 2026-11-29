package br.com.chiken_pix_back.chikenpix;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableScheduling
@SpringBootApplication
public class ChikenPixApplication {

    public static void main(String[] args) {
        SpringApplication.run(ChikenPixApplication.class, args);
    }
}
