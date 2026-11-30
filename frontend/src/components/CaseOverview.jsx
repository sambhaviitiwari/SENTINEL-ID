
import {
  Download,
  Clock3,
  FileImage,
  Fingerprint,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Hash,
  AlertTriangle,
  LoaderCircle,
  Activity,
  Cpu,
  CheckCircle2,
  XCircle,
  Info,
} from "lucide-react";
import { useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8001";

function CaseOverview({ caseData }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  const currentCase = caseData || {
    case_id: "NO CASE SELECTED",
    filename: "No evidence selected",
    file_type: "unknown",
    risk_level: "INCONCLUSIVE",
    risk_score: null,
    created_at: null,
    findings: [],
    analysis_details: null,
  };

  const analysis = currentCase.analysis_details || {};

  const documentAnalysis = analysis.document_analysis || {};
  const documentDetails = documentAnalysis.details || {};

  const faceAnalysis = analysis.face_analysis || {};
  const faceDetails = faceAnalysis.details || {};

  const identityAnalysis = analysis.identity_analysis || {};
  const identityDetails = identityAnalysis.details || {};

  const syntheticAnalysis = analysis.synthetic_media_analysis || {};
  const syntheticDetails = syntheticAnalysis.details || {};

  // ---------------------------------------------------------
  // SYNTHETIC MEDIA ANALYSIS
  // ---------------------------------------------------------

  const classifierStatus =
    syntheticDetails.classifier_status || "not_attempted";

  // Support current and legacy backend response fields.
  const syntheticPredictionValue =
    syntheticDetails.prediction ??
    syntheticDetails.synthetic_media_prediction;

  // A legacy response may not contain classifier_status.
  // In that case, deepfake_detection_performed confirms that
  // the backend actually completed its inference.
  const syntheticInferenceCompleted =
    syntheticDetails.deepfake_detection_performed === true &&
    typeof syntheticPredictionValue === "string" &&
    syntheticPredictionValue.trim().length > 0 &&
    (
      !syntheticDetails.classifier_status ||
      classifierStatus === "completed"
    );

  const syntheticPrediction = syntheticInferenceCompleted
    ? syntheticPredictionValue
    : null;

  const rawConfidence =
    syntheticDetails.model_confidence ??
    syntheticDetails.prediction_confidence_percent;

  const parsedConfidence = Number(rawConfidence);

  const hasSyntheticConfidence =
    syntheticInferenceCompleted &&
    rawConfidence !== null &&
    rawConfidence !== undefined &&
    rawConfidence !== "" &&
    Number.isFinite(parsedConfidence);

  const syntheticConfidence = hasSyntheticConfidence
    ? Math.min(100, Math.max(0, parsedConfidence))
    : null;

  const syntheticProbabilities =
    syntheticDetails.probabilities ??
    syntheticDetails.class_probabilities ??
    {};

  const probabilityEntries = Object.entries(
    syntheticProbabilities || {}
  )
    .map(([label, probability]) => ({
      label,
      value: Number(probability),
    }))
    .filter(
      (item) =>
        Number.isFinite(item.value) &&
        item.value >= 0
    );

  const syntheticSkipReason =
    syntheticDetails.deepfake_skip_reason ||
    syntheticDetails.classifier_error ||
    "";

  // ---------------------------------------------------------
  // FACE DETECTOR AVAILABILITY
  // ---------------------------------------------------------

  const faceDetectorAvailable =
    syntheticDetails.face_detector_available === true;

  const faceDetectorStatus =
    typeof syntheticDetails.face_detector_available !== "boolean"
      ? "UNKNOWN"
      : faceDetectorAvailable
        ? "AVAILABLE"
        : "UNAVAILABLE";

  // ---------------------------------------------------------
  // CLASSIFIER AVAILABILITY
  // ---------------------------------------------------------

  // Prefer classifier_loaded from the updated backend.
  // Use detection_model_available only for legacy responses
  // that do not provide classifier_loaded.
  const classifierLoaded =
    syntheticDetails.classifier_loaded === true ||
    (
      syntheticDetails.classifier_loaded == null &&
      syntheticDetails.detection_model_available === true
    );

  const syntheticModelAvailable =
    classifierLoaded || syntheticInferenceCompleted;

  const syntheticModelStatus =
    classifierStatus === "face_detector_unavailable"
      ? "BLOCKED BY FACE DETECTOR"
      : classifierStatus === "no_face_detected" ||
          classifierStatus === "not_invoked"
        ? "NOT INVOKED"
        : syntheticModelAvailable
          ? "AVAILABLE"
          : classifierStatus === "failed"
            ? "EXECUTION FAILED"
            : "UNAVAILABLE";

  // Support current and legacy face-count field names.
  const syntheticFaceCountValue =
    syntheticDetails.detected_face_count ??
    syntheticDetails.face_count;

  const parsedFaceCount = Number(syntheticFaceCountValue);

  const syntheticFaceCount =
    Number.isFinite(parsedFaceCount) && parsedFaceCount >= 0
      ? parsedFaceCount
      : 0;

  const syntheticStatusLabel = getClassifierStatusLabel(
    classifierStatus,
    syntheticInferenceCompleted,
    syntheticModelAvailable
  );

  // ---------------------------------------------------------
  // GENERAL CASE INFORMATION
  // ---------------------------------------------------------

  // Experimental model output does not determine overall case risk.
  const riskLevel = "INCONCLUSIVE";

  const rawDocumentScore = documentAnalysis.risk_score;
  const parsedDocumentScore = Number(rawDocumentScore);

  const hasDocumentScore =
    rawDocumentScore !== null &&
    rawDocumentScore !== undefined &&
    rawDocumentScore !== "" &&
    Number.isFinite(parsedDocumentScore);

  const scoreDisplay = hasDocumentScore
    ? parsedDocumentScore.toFixed(2)
    : "N/A";

  const hash =
    documentDetails.sha256 ||
    syntheticDetails.sha256 ||
    identityDetails.sha256 ||
    "";

  const hashCalculated = Boolean(hash);

  // Prefer document-analysis metadata, then use the
  // synthetic-media analyzer's metadata as a fallback.
  const dimensions =
    documentDetails.image_dimensions ||
    (
      syntheticDetails.image_width &&
      syntheticDetails.image_height
        ? {
            width: syntheticDetails.image_width,
            height: syntheticDetails.image_height,
          }
        : null
    );

  const imageDimensions =
    dimensions?.width && dimensions?.height
      ? `${dimensions.width} x ${dimensions.height}`
      : "N/A";

  const rawFileSize =
    documentDetails.size_bytes ??
    syntheticDetails.file_size_bytes;

  const fileSize = Number(rawFileSize);

  const fileSizeDisplay =
    rawFileSize !== null &&
    rawFileSize !== undefined &&
    rawFileSize !== "" &&
    Number.isFinite(fileSize) &&
    fileSize >= 0
      ? formatFileSize(fileSize)
      : "N/A";

  const detectedFormat =
    documentDetails.image_format_detected ||
    documentDetails.file_extension ||
    currentCase.file_type ||
    "Unknown";

  const signatureStatus =
    documentDetails.signature_check || "Not available";

  const metadataStatus =
    documentDetails.metadata_inspection || "Not available";

  const exifStatus =
    documentDetails.exif_metadata_present === true
      ? "PRESENT"
      : documentDetails.exif_metadata_present === false
        ? "NOT PRESENT"
        : "NOT CHECKED";

  const authenticityStatus =
    documentDetails.authenticity_status || "not_verified";

  const faceDetectionStatus =
    faceDetails.face_detection_performed === true
      ? "PERFORMED"
      : faceDetails.face_detection_performed === false
        ? "NOT PERFORMED"
        : "NOT AVAILABLE";

  const identityVerified =
    identityDetails.identity_verified === true;

  // ---------------------------------------------------------
  // REPORT DOWNLOAD
  // ---------------------------------------------------------

  async function downloadReport() {
    if (!caseData?.case_id || downloading) {
      return;
    }

    setDownloading(true);
    setDownloadError("");

    let objectUrl;

    try {
      const response = await fetch(
        `${API_BASE}/api/v1/cases/${encodeURIComponent(
          currentCase.case_id
        )}/report`
      );

      if (!response.ok) {
        throw new Error(
          `Report download failed with HTTP ${response.status}`
        );
      }

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("application/pdf")) {
        throw new Error("The server did not return a PDF file.");
      }

      const blob = await response.blob();

      objectUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = objectUrl;
      link.download =
        `${currentCase.case_id}-investigation-report.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error(
        "Investigation report download failed:",
        error
      );

      setDownloadError(
        error.message ||
          "Unable to download the investigation report. Check the backend connection."
      );
    } finally {
      if (objectUrl) {
        window.setTimeout(() => {
          window.URL.revokeObjectURL(objectUrl);
        }, 1000);
      }

      setDownloading(false);
    }
  }

  // ---------------------------------------------------------
  // COMPONENT UI
  // ---------------------------------------------------------

  return (
    <section className="case-overview">

      {/* CASE HEADER */}

      <div className="case-heading">
        <div>
          <div className="eyebrow-row">
            <span className="eyebrow">
              ACTIVE INVESTIGATION
            </span>

            <span className="case-live">
              <span />
              {caseData ? "CASE LOADED" : "AWAITING CASE"}
            </span>
          </div>

          <h1>{currentCase.case_id}</h1>

          <div className="case-meta">
            <span>{currentCase.filename}</span>

            <span className="meta-divider">/</span>

            <span>
              {String(
                currentCase.file_type || "unknown"
              ).toUpperCase()}
            </span>

            <span className="meta-divider">/</span>

            <span>IDENTITY ANALYSIS</span>
          </div>
        </div>

        <button
          className="case-action"
          type="button"
          onClick={downloadReport}
          disabled={!caseData?.case_id || downloading}
          title="Download the investigation report for this case"
        >
          {downloading ? (
            <>
              GENERATING REPORT
              <LoaderCircle
                className="download-spinner"
                size={15}
              />
            </>
          ) : (
            <>
              DOWNLOAD REPORT
              <Download size={15} />
            </>
          )}
        </button>
      </div>

      {downloadError && (
        <div className="document-disclaimer" role="alert">
          <AlertTriangle size={17} />

          <p>
            <strong>REPORT DOWNLOAD FAILED:</strong>{" "}
            {downloadError}
          </p>
        </div>
      )}

      {/* MAIN CASE GRID */}

      <div className="case-grid">

        {/* EVIDENCE PREVIEW */}

        <div className="evidence-panel">
          <div className="panel-label">
            <span>EVIDENCE PREVIEW</span>
            <span className="panel-index">01 / 04</span>
          </div>

          <div className="evidence-preview">
            <div className="corner top-left" />
            <div className="corner top-right" />
            <div className="corner bottom-left" />
            <div className="corner bottom-right" />

            <div className="evidence-placeholder">
              <FileImage size={42} strokeWidth={1.1} />

              <span>VISUAL EVIDENCE</span>

              <small>
                {String(
                  currentCase.file_type || "unknown"
                ).toUpperCase()}
                {" // SOURCE FILE"}
              </small>
            </div>

            <div className="evidence-scan-line" />

            <div className="evidence-coordinates">
              <span>IMG.001</span>
              <span>LOCAL SOURCE</span>
            </div>
          </div>

          <div className="evidence-footer">
            <span>
              <Clock3 size={12} />
              RECEIVED {formatTime(currentCase.created_at)}
            </span>

            <span>
              {hashCalculated
                ? "SHA-256 CALCULATED"
                : "HASH STATUS UNKNOWN"}
            </span>
          </div>
        </div>

        {/* THREAT ASSESSMENT */}

        <div className="risk-panel">
          <div className="panel-label">
            <span>THREAT ASSESSMENT</span>
            <ShieldAlert size={15} />
          </div>

          <div className="risk-display">
            <div className="risk-number">
              {riskLevel}
            </div>

            <div className={`risk-level ${riskLevel.toLowerCase()}`}>
              <span />
              {riskLevel}
            </div>

            <p>
              The overall assessment is inconclusive. The
              document file-check score below reflects
              structural checks only, not verified identity
              authenticity or deepfake risk.
            </p>
          </div>

          <div className="risk-scale">
            <div className="scale-track" />

            <div className="scale-labels">
              <span>LOW</span>
              <span>MEDIUM</span>
              <span>HIGH</span>
              <span>CRITICAL</span>
            </div>
          </div>

          <div className="assessment-grid">
            <AssessmentItem
              icon={ShieldAlert}
              label="DOCUMENT"
              value={
                documentAnalysis.status === "completed"
                  ? "STRUCTURE CHECKED"
                  : "LIMITED CHECKS"
              }
              state={
                documentAnalysis.status === "completed"
                  ? "complete"
                  : "pending"
              }
            />

            <AssessmentItem
              icon={Fingerprint}
              label="IDENTITY"
              value={
                identityVerified
                  ? "VERIFIED"
                  : "NOT VERIFIED"
              }
              state="pending"
            />

            <AssessmentItem
              icon={ScanSearch}
              label="FORENSICS"
              value={
                faceDetails.face_detection_performed === true
                  ? "FACE CHECK PERFORMED"
                  : "LIMITED CHECKS"
              }
              state="pending"
            />

            <AssessmentItem
              icon={Sparkles}
              label="SYNTHETIC"
              value={
                syntheticInferenceCompleted
                  ? "MODEL INFERENCE COMPLETED"
                  : classifierStatus === "no_face_detected"
                    ? "NO FACE DETECTED"
                    : classifierStatus === "face_detector_unavailable"
                      ? "FACE DETECTOR UNAVAILABLE"
                      : syntheticModelAvailable
                        ? "MODEL AVAILABLE"
                        : classifierStatus === "failed"
                          ? "EXECUTION FAILED"
                          : "MODEL NOT AVAILABLE"
              }
              state={
                syntheticInferenceCompleted
                  ? "complete"
                  : "pending"
              }
            />
          </div>
        </div>
      </div>

      {/* DOCUMENT INTELLIGENCE */}

      <section className="document-intelligence">
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              EVIDENCE INSPECTION // 02
            </span>

            <h2>Document Intelligence</h2>
          </div>

          <div className="document-status">
            <span />

            {documentAnalysis.status === "completed"
              ? "INSPECTION COMPLETED"
              : "INSPECTION STATUS LIMITED"}
          </div>
        </div>

        <div className="document-metadata-grid">
          <MetadataItem
            label="FILE FORMAT"
            value={String(detectedFormat).toUpperCase()}
          />

          <MetadataItem
            label="FILE SIZE"
            value={fileSizeDisplay}
          />

          <MetadataItem
            label="IMAGE DIMENSIONS"
            value={imageDimensions}
          />

          <MetadataItem
            label="FILE SIGNATURE"
            value={String(signatureStatus).toUpperCase()}
          />

          <MetadataItem
            label="METADATA INSPECTION"
            value={String(metadataStatus).toUpperCase()}
          />

          <MetadataItem
            label="EXIF METADATA"
            value={exifStatus}
          />

          <MetadataItem
            label="AUTHENTICITY"
            value={formatLabel(authenticityStatus)}
          />

          <MetadataItem
            label="FILE CHECK SCORE"
            value={scoreDisplay}
          />
        </div>

        {/* CRYPTOGRAPHIC FINGERPRINT */}

        <div className="fingerprint-panel">
          <div className="fingerprint-heading">
            <div className="fingerprint-icon">
              <Hash size={17} />
            </div>

            <div>
              <span>
                CRYPTOGRAPHIC EVIDENCE IDENTIFIER
              </span>

              <strong>SHA-256 FINGERPRINT</strong>
            </div>

            <span
              className={`fingerprint-badge ${
                hashCalculated ? "available" : ""
              }`}
            >
              {hashCalculated
                ? "CALCULATED"
                : "UNAVAILABLE"}
            </span>
          </div>

          <div className="fingerprint-value">
            {hashCalculated
              ? hash
              : "No SHA-256 fingerprint available"}
          </div>

          <p>
            This hash identifies the file contents used during
            analysis. Matching hashes can help establish that
            two files are byte-for-byte identical; a hash alone
            does not establish that a document is genuine.
          </p>
        </div>

        {/* SECONDARY METADATA */}

        <div className="document-metadata-grid secondary-metadata">
          <MetadataItem
            label="FACE DETECTION"
            value={faceDetectionStatus}
          />

          <MetadataItem
            label="FACE DETECTOR AVAILABILITY"
            value={faceDetectorStatus}
          />

          <MetadataItem
            label="CLASSIFIER AVAILABILITY"
            value={syntheticModelStatus}
          />

          <MetadataItem
            label="IDENTITY VERIFICATION"
            value={
              identityVerified
                ? "VERIFIED"
                : "NOT VERIFIED"
            }
          />

          <MetadataItem
            label="STRUCTURAL VALIDATION"
            value={formatLabel(
              documentDetails.structural_validation ||
                "Not available"
            )}
          />
        </div>

        {/* ANALYSIS LIMITATION */}

        <div className="document-disclaimer">
          <AlertTriangle size={17} />

          <p>
            <strong>ANALYSIS LIMITATION:</strong> A passed
            file-signature or structural check does not prove
            that a document is authentic. Identity verification
            and synthetic-media detection are not confirmed
            unless their dedicated analysis models actually run
            and produce validated results. The overall case
            remains inconclusive.
          </p>
        </div>
      </section>

      {/* SYNTHETIC MEDIA INTELLIGENCE */}

      <section
        className="synthetic-intelligence"
        style={syntheticPanelStyle}
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">
              AI FORENSICS // 03
            </span>

            <h2>Synthetic Media Intelligence</h2>
          </div>

          <div
            className="document-status"
            style={{
              color: syntheticInferenceCompleted
                ? "#83c9a5"
                : "#d4ad70",
            }}
          >
            <span
              style={{
                background: syntheticInferenceCompleted
                  ? "#83c9a5"
                  : "#d4ad70",
              }}
            />

            {syntheticStatusLabel}
          </div>
        </div>

        {/* SYNTHETIC MEDIA METRICS */}

        <div
          className="synthetic-overview-grid"
          style={syntheticMetricsGridStyle}
        >
          <SyntheticMetric
            icon={Cpu}
            label="CLASSIFIER STATUS"
            value={formatLabel(classifierStatus)}
          />

          <SyntheticMetric
            icon={Activity}
            label="FACE DETECTOR"
            value={faceDetectorStatus}
          />

          <SyntheticMetric
            icon={ScanSearch}
            label="FACES DETECTED"
            value={String(syntheticFaceCount)}
          />

          <SyntheticMetric
            icon={Sparkles}
            label="INFERENCE"
            value={
              syntheticInferenceCompleted
                ? "COMPLETED"
                : "NOT COMPLETED"
            }
          />

          <SyntheticMetric
            icon={Activity}
            label="CLASSIFIER AVAILABILITY"
            value={syntheticModelStatus}
          />
        </div>

        {/* MODEL PREDICTION */}

        <div className="synthetic-result-panel">
          <div className="synthetic-result-heading">
            <div>
              <span>CLASSIFICATION OUTPUT</span>
              <h3>Model Assessment</h3>
            </div>

            {syntheticInferenceCompleted ? (
              <CheckCircle2
                size={21}
                color="#83c9a5"
              />
            ) : (
              <Info
                size={21}
                color="#d4ad70"
              />
            )}
          </div>

          {syntheticInferenceCompleted ? (
            <>
              <div className="synthetic-prediction">
                <div>
                  <span>MODEL PREDICTION</span>

                  <strong>
                    {formatLabel(syntheticPrediction)}
                  </strong>
                </div>

                <div className="synthetic-confidence">
                  <span>MODEL CONFIDENCE</span>

                  <strong>
                    {hasSyntheticConfidence
                      ? `${syntheticConfidence.toFixed(2)}%`
                      : "N/A"}
                  </strong>
                </div>
              </div>

              {hasSyntheticConfidence && (
                <div className="synthetic-confidence-track">
                  <div
                    className="synthetic-confidence-fill"
                    style={{
                      width: `${syntheticConfidence}%`,
                    }}
                  />
                </div>
              )}

              {probabilityEntries.length > 0 && (
                <div className="synthetic-probabilities">
                  <div className="synthetic-subheading">
                    <span>CLASS PROBABILITIES</span>
                    <span>MODEL OUTPUT</span>
                  </div>

                  {probabilityEntries.map((item) => {
                    const percentage = Math.min(
                      100,
                      Math.max(0, item.value)
                    );

                    return (
                      <div
                        className="synthetic-probability-row"
                        key={item.label}
                      >
                        <div className="synthetic-probability-label">
                          <span>
                            {formatLabel(item.label)}
                          </span>

                          <strong>
                            {percentage.toFixed(2)}%
                          </strong>
                        </div>

                        <div className="synthetic-probability-track">
                          <div
                            className="synthetic-probability-fill"
                            style={{
                              width: `${percentage}%`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="synthetic-experimental-warning">
                <AlertTriangle size={17} />

                <p>
                  <strong>EXPERIMENTAL MODEL OUTPUT:</strong>{" "}
                  This prediction represents the output of the
                  configured image classifier. It is not a
                  validated forensic conclusion and does not
                  establish that an image, document, or identity
                  is genuine or manipulated. Do not use this
                  result alone for identity, fraud, or security
                  decisions.
                </p>
              </div>
            </>
          ) : (
            <div className="synthetic-unavailable">
              <div className="synthetic-unavailable-icon">
                {classifierStatus === "failed" ? (
                  <XCircle size={25} />
                ) : (
                  <Info size={25} />
                )}
              </div>

              <div>
                <strong>
                  {classifierStatus === "failed"
                    ? "CLASSIFIER EXECUTION FAILED"
                    : classifierStatus === "loading" ||
                        classifierStatus === "running"
                      ? "CLASSIFIER IS PROCESSING"
                      : classifierStatus === "no_face_detected"
                        ? "NO FACE REGION DETECTED"
                        : classifierStatus === "face_detector_unavailable"
                          ? "FACE DETECTOR UNAVAILABLE"
                          : syntheticModelAvailable
                            ? "INFERENCE NOT PERFORMED"
                            : "CLASSIFIER NOT AVAILABLE"}
                </strong>

                <p>
                  {syntheticSkipReason ||
                    (classifierStatus === "no_face_detected"
                      ? "No face regions were detected in this image. The face-based classifier was therefore not invoked. No synthetic-media prediction was generated."
                      : classifierStatus === "face_detector_unavailable"
                        ? "The face detection component could not be loaded. Synthetic-media classification was not performed."
                        : classifierStatus === "loading" ||
                            classifierStatus === "running"
                          ? "The classifier is processing this evidence. A completed prediction is not available yet."
                          : syntheticModelAvailable
                            ? "The model is available, but no completed inference result was returned for this evidence."
                            : classifierStatus === "failed"
                              ? "The classifier could not complete its analysis. No prediction is available for this evidence."
                              : "The synthetic-media classifier was not available for this analysis. No prediction has been generated.")}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="synthetic-scope-note">
          <Info size={16} />

          <p>
            <strong>MODEL SCOPE:</strong> Model availability,
            face detection, and model inference are separate
            stages. A loaded model does not mean that inference
            was performed. A completed prediction does not
            establish forensic validity. The overall case
            classification therefore remains inconclusive.
          </p>
        </div>
      </section>
    </section>
  );
}

// ---------------------------------------------------------
// ASSESSMENT COMPONENT
// ---------------------------------------------------------

function AssessmentItem({
  icon: Icon,
  label,
  value,
  state,
}) {
  return (
    <div className="assessment-item">
      <div className={`assessment-icon ${state}`}>
        <Icon size={13} strokeWidth={2} />
      </div>

      <div className="assessment-copy">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// METADATA COMPONENT
// ---------------------------------------------------------

function MetadataItem({ label, value }) {
  return (
    <div className="document-metadata-item">
      <span>{label}</span>
      <strong>{value || "N/A"}</strong>
    </div>
  );
}

// ---------------------------------------------------------
// SYNTHETIC METRIC COMPONENT
// ---------------------------------------------------------

function SyntheticMetric({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div
      className="synthetic-metric"
      style={syntheticMetricStyle}
    >
      <div
        className="synthetic-metric-icon"
        style={syntheticMetricIconStyle}
      >
        <Icon size={16} />
      </div>

      <div style={{ minWidth: 0 }}>
        <span style={syntheticMetricLabelStyle}>
          {label}
        </span>

        <strong style={syntheticMetricValueStyle}>
          {value}
        </strong>
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// SYNTHETIC METRICS RESPONSIVE STYLES
// ---------------------------------------------------------

const syntheticMetricsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: "12px",
  marginTop: "20px",
  marginBottom: "20px",
};

const syntheticMetricStyle = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  minWidth: 0,
  padding: "15px",
  border: "1px solid var(--border, rgba(255,255,255,0.10))",
  borderRadius: "9px",
  background: "rgba(255,255,255,0.025)",
};

const syntheticMetricIconStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: "34px",
  height: "34px",
  borderRadius: "8px",
  color: "#83c9a5",
  background: "rgba(131,201,165,0.09)",
};

const syntheticMetricLabelStyle = {
  display: "block",
  marginBottom: "5px",
  color: "var(--text-muted, #9299a5)",
  fontSize: "10px",
  letterSpacing: "0.8px",
  lineHeight: 1.4,
};

const syntheticMetricValueStyle = {
  display: "block",
  color: "var(--text-primary, #f1f3f5)",
  fontSize: "13px",
  fontWeight: 600,
  lineHeight: 1.4,
  overflowWrap: "anywhere",
};

// ---------------------------------------------------------
// SYNTHETIC PANEL STYLES
// ---------------------------------------------------------

const syntheticPanelStyle = {
  marginTop: "28px",
  padding: "24px",
  border: "1px solid var(--border, rgba(255,255,255,0.10))",
  borderRadius: "12px",
  background: "rgba(255,255,255,0.015)",
};

// ---------------------------------------------------------
// CLASSIFIER STATUS
// ---------------------------------------------------------

function getClassifierStatusLabel(
  status,
  inferenceCompleted,
  modelAvailable
) {
  if (inferenceCompleted) {
    return "INFERENCE COMPLETED";
  }

  if (status === "failed") {
    return "CLASSIFIER FAILED";
  }

  if (status === "loading") {
    return "MODEL LOADING";
  }

  if (status === "running") {
    return "INFERENCE RUNNING";
  }

  if (status === "no_face_detected") {
    return "NO FACE DETECTED";
  }

  if (status === "face_detector_unavailable") {
    return "FACE DETECTOR UNAVAILABLE";
  }

  if (status === "unsupported_file_type") {
    return "UNSUPPORTED FILE TYPE";
  }

  if (status === "image_decode_failed") {
    return "IMAGE DECODE FAILED";
  }

  if (status === "file_not_found") {
    return "FILE NOT FOUND";
  }

  if (modelAvailable) {
    return "MODEL AVAILABLE";
  }

  return "INFERENCE NOT AVAILABLE";
}

// ---------------------------------------------------------
// FORMATTING HELPERS
// ---------------------------------------------------------

function formatLabel(value) {
  if (value === null || value === undefined || value === "") {
    return "N/A";
  }

  return String(value)
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) =>
      character.toUpperCase()
    );
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "N/A";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTime(timestamp) {
  if (!timestamp) {
    return "--:--";
  }

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "--:--";
  }

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default CaseOverview;
