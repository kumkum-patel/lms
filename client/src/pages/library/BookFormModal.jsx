import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaPlus } from "react-icons/fa";

const API = "http://localhost:5000/api/library";
const SUBJECT_ASSIGN_API = "http://localhost:5000/api/subject-assign";

const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

const initialForm = {
  title: "",
  isbn: "",
  category: "",
  department: "",
  semester: "",
  subject: "",
  author: "",
  publisher: "",
  edition: "",
  language: "English",
  shelfNumber: "",
  rackNumber: "",
  totalCopies: 1,
  description: "",
  status: "Active",
};

function BookFormModal({ book, onClose, onSuccess }) {
  const isEditing = !!book;

  const [formData, setFormData] = useState(initialForm);
  const [coverFile, setCoverFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [publishers, setPublishers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [quickAdd, setQuickAdd] = useState(null);
  const [quickAddValue, setQuickAddValue] = useState("");
  const [quickAddSaving, setQuickAddSaving] = useState(false);

  useEffect(() => {
    if (book) {
      setFormData({
        title: book.title || "",
        isbn: book.isbn || "",
        category: book.category?._id || "",
        department: book.department?._id || "",
        semester: book.semester?._id || "",
        subject: book.subject?._id || "",
        author: book.author?._id || "",
        publisher: book.publisher?._id || "",
        edition: book.edition || "",
        language: book.language || "English",
        shelfNumber: book.shelfNumber || "",
        rackNumber: book.rackNumber || "",
        totalCopies: book.totalCopies ?? 1,
        description: book.description || "",
        status: book.status || "Active",
      });
    }
  }, [book]);

  useEffect(() => {
    const fetchLookups = async () => {
      try {
        const [catRes, authRes, pubRes, deptRes] = await Promise.all([
          axios.get(`${API}/categories`, authHeader()),
          axios.get(`${API}/authors`, authHeader()),
          axios.get(`${API}/publishers`, authHeader()),
          axios.get(`${SUBJECT_ASSIGN_API}/courses`),
        ]);
        setCategories(catRes.data.categories || []);
        setAuthors(authRes.data.authors || []);
        setPublishers(pubRes.data.publishers || []);
        setDepartments(deptRes.data.courses || []);
      } catch (err) {
        toast.error("Failed to load form options");
      }
    };
    fetchLookups();
  }, []);

  useEffect(() => {
    const fetchSemesters = async () => {
      setSemesters([]); setSubjects([]);
      if (!formData.department) return;
      try {
        const yearsRes = await axios.get(`${SUBJECT_ASSIGN_API}/years/${formData.department}`);
        const years = yearsRes.data.years || [];
        const allSemesters = [];
        for (const y of years) {
          const semRes = await axios.get(`${SUBJECT_ASSIGN_API}/semesters/${y._id}`);
          allSemesters.push(...(semRes.data.semesters || []));
        }
        setSemesters(allSemesters);
      } catch (err) {
        // non-fatal
      }
    };
    fetchSemesters();
  }, [formData.department]);

  useEffect(() => {
    const fetchSubjects = async () => {
      setSubjects([]);
      if (!formData.semester) return;
      try {
        const res = await axios.get(`${SUBJECT_ASSIGN_API}/subjects/${formData.semester}`);
        setSubjects(res.data.subjects || []);
      } catch (err) {
        // non-fatal
      }
    };
    fetchSubjects();
  }, [formData.semester]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const next = {};
    if (!formData.title.trim()) next.title = "Title is required";
    if (!formData.isbn.trim()) next.isbn = "ISBN is required";
    if (!formData.category) next.category = "Category is required";
    if (!formData.author) next.author = "Author is required";
    if (!formData.publisher) next.publisher = "Publisher is required";
    if (formData.totalCopies === "" || Number(formData.totalCopies) < 0) {
      next.totalCopies = "Enter a valid number of copies";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== "" && value !== undefined) fd.append(key, value);
      });
      if (coverFile) fd.append("coverImage", coverFile);

      if (isEditing) {
        await axios.put(`${API}/books/${book._id}`, fd, {
          headers: { ...authHeader().headers, "Content-Type": "multipart/form-data" },
        });
        toast.success("Book updated successfully");
      } else {
        await axios.post(`${API}/books`, fd, {
          headers: { ...authHeader().headers, "Content-Type": "multipart/form-data" },
        });
        toast.success("Book added successfully");
      }
      onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save book");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!quickAddValue.trim()) return;

    setQuickAddSaving(true);
    try {
      if (quickAdd === "category") {
        const res = await axios.post(`${API}/categories`, { name: quickAddValue }, authHeader());
        setCategories((prev) => [...prev, res.data.category]);
        setFormData((prev) => ({ ...prev, category: res.data.category._id }));
      } else if (quickAdd === "author") {
        const res = await axios.post(`${API}/authors`, { name: quickAddValue }, authHeader());
        setAuthors((prev) => [...prev, res.data.author]);
        setFormData((prev) => ({ ...prev, author: res.data.author._id }));
      } else if (quickAdd === "publisher") {
        const res = await axios.post(`${API}/publishers`, { name: quickAddValue }, authHeader());
        setPublishers((prev) => [...prev, res.data.publisher]);
        setFormData((prev) => ({ ...prev, publisher: res.data.publisher._id }));
      }
      toast.success("Added");
      setQuickAdd(null);
      setQuickAddValue("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to add");
    } finally {
      setQuickAddSaving(false);
    }
  };

  const renderQuickAddRow = (key, label) =>
    quickAdd === key && (
      <form className="d-flex gap-2 mt-2" onSubmit={handleQuickAdd}>
        <input
          type="text"
          className="form-control form-control-sm"
          placeholder={`New ${label} name`}
          value={quickAddValue}
          onChange={(e) => setQuickAddValue(e.target.value)}
          autoFocus
        />
        <button className="btn btn-sm btn-primary" disabled={quickAddSaving} type="submit">
          {quickAddSaving ? "..." : "Save"}
        </button>
        <button className="btn btn-sm btn-outline-secondary" type="button" onClick={() => setQuickAdd(null)}>
          Cancel
        </button>
      </form>
    );

  return (
    <div className="enquiry-modal-overlay" onClick={onClose}>
      <div className="enquiry-modal-card" style={{ width: "720px" }} onClick={(e) => e.stopPropagation()}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">{isEditing ? "Edit Book" : "Add Book"}</h5>
          <button className="btn-close" onClick={onClose}></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label small fw-medium">Title *</label>
              <input
                type="text" name="title" className={`form-control ${errors.title ? "is-invalid" : ""}`}
                value={formData.title} onChange={handleChange}
              />
              {errors.title && <div className="invalid-feedback">{errors.title}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">ISBN *</label>
              <input
                type="text" name="isbn" className={`form-control ${errors.isbn ? "is-invalid" : ""}`}
                value={formData.isbn} onChange={handleChange}
              />
              {errors.isbn && <div className="invalid-feedback">{errors.isbn}</div>}
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Category *</label>
              <div className="d-flex gap-1">
                <select
                  name="category" className={`form-select ${errors.category ? "is-invalid" : ""}`}
                  value={formData.category} onChange={handleChange}
                >
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setQuickAdd("category")}><FaPlus /></button>
              </div>
              {errors.category && <div className="invalid-feedback d-block">{errors.category}</div>}
              {renderQuickAddRow("category", "category")}
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Author *</label>
              <div className="d-flex gap-1">
                <select
                  name="author" className={`form-select ${errors.author ? "is-invalid" : ""}`}
                  value={formData.author} onChange={handleChange}
                >
                  <option value="">Select author</option>
                  {authors.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                </select>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setQuickAdd("author")}><FaPlus /></button>
              </div>
              {errors.author && <div className="invalid-feedback d-block">{errors.author}</div>}
              {renderQuickAddRow("author", "author")}
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Publisher *</label>
              <div className="d-flex gap-1">
                <select
                  name="publisher" className={`form-select ${errors.publisher ? "is-invalid" : ""}`}
                  value={formData.publisher} onChange={handleChange}
                >
                  <option value="">Select publisher</option>
                  {publishers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setQuickAdd("publisher")}><FaPlus /></button>
              </div>
              {errors.publisher && <div className="invalid-feedback d-block">{errors.publisher}</div>}
              {renderQuickAddRow("publisher", "publisher")}
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Department</label>
              <select name="department" className="form-select" value={formData.department} onChange={handleChange}>
                <option value="">Select department</option>
                {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Semester</label>
              <select name="semester" className="form-select" value={formData.semester} onChange={handleChange} disabled={!formData.department}>
                <option value="">Select semester</option>
                {semesters.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Subject</label>
              <select name="subject" className="form-select" value={formData.subject} onChange={handleChange} disabled={!formData.semester}>
                <option value="">Select subject</option>
                {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-medium">Edition</label>
              <input type="text" name="edition" className="form-control" value={formData.edition} onChange={handleChange} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-medium">Language</label>
              <input type="text" name="language" className="form-control" value={formData.language} onChange={handleChange} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-medium">Shelf Number</label>
              <input type="text" name="shelfNumber" className="form-control" value={formData.shelfNumber} onChange={handleChange} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-medium">Rack Number</label>
              <input type="text" name="rackNumber" className="form-control" value={formData.rackNumber} onChange={handleChange} />
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-medium">Total Copies *</label>
              <input
                type="number" min="0" name="totalCopies"
                className={`form-control ${errors.totalCopies ? "is-invalid" : ""}`}
                value={formData.totalCopies} onChange={handleChange}
              />
              {errors.totalCopies && <div className="invalid-feedback">{errors.totalCopies}</div>}
              {isEditing && (
                <div className="form-text">
                  Currently {book.availableCopies} available. Increasing total adds new available copies.
                </div>
              )}
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Status</label>
              <select name="status" className="form-select" value={formData.status} onChange={handleChange}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Lost">Lost</option>
                <option value="Damaged">Damaged</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-medium">Cover Image</label>
              <input
                type="file" accept="image/jpeg,image/png,image/webp" className="form-control"
                onChange={(e) => setCoverFile(e.target.files[0])}
              />
            </div>

            <div className="col-12">
              <label className="form-label small fw-medium">Description</label>
              <textarea
                name="description" rows="3" className="form-control"
                value={formData.description} onChange={handleChange}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn text-white w-100 mt-4"
            style={{ background: "linear-gradient(135deg,#3b82f6,#9333ea)", borderRadius: "10px" }}
            disabled={submitting}
          >
            {submitting ? "Saving..." : isEditing ? "Update Book" : "Add Book"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default BookFormModal;
