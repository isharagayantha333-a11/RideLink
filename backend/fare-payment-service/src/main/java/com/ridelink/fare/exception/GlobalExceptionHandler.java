package com.ridelink.fare.exception;
import org.springframework.http.*;import org.springframework.web.bind.annotation.*;import org.springframework.web.bind.MethodArgumentNotValidException;import java.util.*;
@RestControllerAdvice public class GlobalExceptionHandler{
 @ExceptionHandler(FareException.class) ResponseEntity<Map<String,Object>> handle(FareException e){return ResponseEntity.badRequest().body(Map.of("status",400,"error",e.getMessage()));}
 @ExceptionHandler(MethodArgumentNotValidException.class) ResponseEntity<Map<String,Object>> validation(MethodArgumentNotValidException e){Map<String,String> f=new LinkedHashMap<>();e.getBindingResult().getFieldErrors().forEach(x->f.put(x.getField(),x.getDefaultMessage()));return ResponseEntity.badRequest().body(Map.of("status",400,"error","Validation failed","fields",f));}
}