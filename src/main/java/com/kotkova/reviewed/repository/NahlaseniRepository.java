package com.kotkova.reviewed.repository;

import com.kotkova.reviewed.model.Nahlaseni;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface NahlaseniRepository extends JpaRepository<Nahlaseni, Long> {
}