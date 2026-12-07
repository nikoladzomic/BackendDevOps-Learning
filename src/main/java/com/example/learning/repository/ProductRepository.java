package com.example.learning.repository;

import com.example.learning.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.domain.Pageable;

public interface ProductRepository extends JpaRepository<Product, Long>,
        JpaSpecificationExecutor<Product> {
    List<Product> findAllByCategoryIdAndActiveTrue(Long categoryId);
    boolean existsByNameAndCategoryId(String name, Long categoryId);

    // Atomsko smanjenje zalihe: vraca 0 ako zaliha nije dovoljna (nema lost-update-a)
    @Modifying
    @Query("UPDATE Product p SET p.stock = p.stock - :qty WHERE p.id = :id AND p.stock >= :qty")
    int decreaseStock(@Param("id") Long id, @Param("qty") int qty);

    @Modifying
    @Query("UPDATE Product p SET p.stock = p.stock + :qty WHERE p.id = :id")
    int increaseStock(@Param("id") Long id, @Param("qty") int qty);

    // Pretraga za chat asistenta: samo aktivni proizvodi, ime ili opis sadrzi tekst, cena do limita
    @Query("SELECT p FROM Product p WHERE p.active = true "
         + "AND (LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%')) "
         + "OR LOWER(p.description) LIKE LOWER(CONCAT('%', :q, '%'))) "
         + "AND p.price <= :maxPrice ORDER BY p.id DESC")
    List<Product> searchForChat(@Param("q") String q,
                                @Param("maxPrice") BigDecimal maxPrice,
                                Pageable pageable);
}