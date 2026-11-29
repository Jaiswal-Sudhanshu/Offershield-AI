import hashlib
import os
from typing import Optional, Tuple, List
from sqlalchemy.orm import Session
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.models.entities import OfferDocument

def calculate_sha256(file_path: str) -> str:
    """Calculate SHA-256 hash of a file using 64KB buffer chunks for maximum disk I/O throughput."""
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(65536):
            sha256.update(chunk)
    return sha256.hexdigest()

def find_exact_duplicate(db: Session, sha256_hash: str, exclude_doc_id: Optional[str] = None) -> Optional[OfferDocument]:
    """Finds an existing offer document with the identical SHA-256 hash."""
    query = db.query(OfferDocument).filter(OfferDocument.sha256_hash == sha256_hash)
    if exclude_doc_id:
        query = query.filter(OfferDocument.id != exclude_doc_id)
    return query.first()

def compute_near_duplicates(
    db: Session,
    current_text: str,
    exclude_doc_id: Optional[str] = None,
    threshold: float = 0.70
) -> Tuple[float, Optional[str]]:
    """
    Computes text similarity against existing documents using TF-IDF + Cosine Similarity.
    Uses column projection (id, offer_id, extracted_text) to minimize memory allocations.
    Returns (highest_similarity_score, matching_offer_id).
    """
    if not current_text or len(current_text.strip()) < 30:
        return 0.0, None

    query = db.query(OfferDocument.id, OfferDocument.offer_id, OfferDocument.extracted_text)
    if exclude_doc_id:
        query = query.filter(OfferDocument.id != exclude_doc_id)

    existing_docs = query.all()
    corpus: List[str] = []
    doc_offer_map: List[str] = []

    for doc_id, offer_id, extracted_text in existing_docs:
        if extracted_text and len(extracted_text.strip()) >= 30:
            corpus.append(extracted_text)
            doc_offer_map.append(offer_id)

    if not corpus:
        return 0.0, None

    try:
        vectorizer = TfidfVectorizer(stop_words="english", max_features=1000)
        # Fit on combined corpus
        all_texts = corpus + [current_text]
        tfidf_matrix = vectorizer.fit_transform(all_texts)

        current_vector = tfidf_matrix[-1]
        corpus_vectors = tfidf_matrix[:-1]

        similarities = cosine_similarity(current_vector, corpus_vectors)[0]

        max_idx = similarities.argmax()
        highest_score = float(similarities[max_idx])

        if highest_score >= threshold:
            return round(highest_score, 4), doc_offer_map[max_idx]
        return round(highest_score, 4), None
    except Exception as e:
        print(f"[DuplicateService] Similarity calculation error: {e}")
        return 0.0, None
