package backend;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentRepository students;

    public StudentController(StudentRepository students) {
        this.students = students;
    }

    @GetMapping
    public List<Student> getStudents() {
        return students.findAll();
    }

    @PostMapping
    public ResponseEntity<Student> addStudent(@Valid @RequestBody StudentRequest request) {
        String rollNumber = request.rollNumber().trim();
        if (students.existsByRollNumber(rollNumber)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Roll number already exists");
        }

        Student saved = students.save(
            new Student(request.name().trim(), rollNumber, request.branch().trim())
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable Long id) {
        if (!students.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found");
        }

        students.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    public record StudentRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 30) String rollNumber,
        @NotBlank @Size(max = 50) String branch
    ) {
    }
}
