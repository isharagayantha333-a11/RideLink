package com.ridelink.ride.config;

import com.ridelink.ride.model.Ride;
import com.ridelink.ride.model.RideStatus;
import com.ridelink.ride.repository.RideRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DemoRideDataSeeder implements CommandLineRunner {

    private final RideRepository repository;

    public DemoRideDataSeeder(RideRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) {

        long existingCount = repository.count();

        if (existingCount >= 120) {
            System.out.println("Demo rides already available: " + existingCount);
            return;
        }

        String[][] locations = {
            {"Colombo Fort", "Bambalapitiya"},
            {"Nugegoda", "Maharagama"},
            {"Battaramulla", "Rajagiriya"},
            {"Kaduwela", "Malabe"},
            {"Gampaha", "Kadawatha"},
            {"Dehiwala", "Mount Lavinia"},
            {"Pettah", "Wellawatte"},
            {"Kiribathgoda", "Kelaniya"},
            {"Negombo", "Katunayake"},
            {"Panadura", "Moratuwa"},
            {"Kollupitiya", "Colombo 07"},
            {"Boralesgamuwa", "Piliyandala"},
            {"Homagama", "Kottawa"},
            {"Wattala", "Ja-Ela"},
            {"Kotte", "Thalawathugoda"}
        };

        List<Ride> rides = new java.util.ArrayList<>();

        for (int i = (int) existingCount + 1; i <= 120; i++) {

            Ride ride = new Ride(
                "DEMO-PASSENGER-" + String.format("%03d", i),
                locations[(i - 1) % locations.length][0],
                locations[(i - 1) % locations.length][1]
            );

            RideStatus rideStatus;

            if (i <= 70) {
                rideStatus = RideStatus.COMPLETED;
            } else if (i <= 80) {
                rideStatus = RideStatus.CANCELLED;
            } else if (i <= 85) {
                rideStatus = RideStatus.IN_PROGRESS;
            } else if (i <= 95) {
                rideStatus = RideStatus.ACCEPTED;
            } else if (i <= 105) {
                rideStatus = RideStatus.ASSIGNED;
            } else {
                rideStatus = RideStatus.REQUESTED;
            }

            ride.setStatus(rideStatus);

            if (rideStatus != RideStatus.REQUESTED) {
                ride.setDriverId(
                    "DEMO-DRIVER-" + String.format("%03d", ((i - 1) % 10) + 1)
                );
            }

            rides.add(ride);
        }

        repository.saveAll(rides);

        System.out.println("==================================");
        System.out.println("RideLink Demo Data Created!");
        System.out.println("Total rides: " + repository.count());
        System.out.println("==================================");
    }
}
